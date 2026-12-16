// Hand gesture recognition (HGR): control the 3D view with one hand in front of the laptop camera.
// Off by default. Runs fully in the browser (MediaPipe); video never leaves the computer.
//
// Gestures (kept to a minimum, following Meta / Ultraleap hand-tracking guidelines):
//   move hand            → cursor (follows the knuckles, so pinching doesn't drag it down)
//   quick pinch          → click (select a figure, or press a button / layer row under the cursor)
//   pinch + drag         → orbit the view
//   hold thumb up        → reset view
// The mouse always wins: any mouse activity pauses gestures for CONFIG.mousePriorityMs.

const MP_VERSION = '0.10.14';
const MP_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';

export const CONFIG = {
  // cursor smoothing (One Euro filter): lower minCutoff = steadier when still, higher beta = less lag when moving fast
  minCutoff: 1.0, beta: 0.007,
  // reach: part of the camera frame mapped to the full screen (smaller span = less arm movement)
  zoneX: [0.22, 0.78], zoneY: [0.25, 0.75],
  // pinch: thumb–index distance relative to hand size; two thresholds stop flicker
  pinchOn: 0.28, pinchOff: 0.45,
  rewindMs: 120,        // on pinch, the click lands where the cursor was this long ago (cancels pinch wobble)
  dragPx: 30,           // movement before a pinch counts as a drag instead of a click
  clickMaxMs: 700,      // a pinch held longer than this without dragging does nothing
  orbitSpeed: 0.006,    // radians of rotation per pixel of pinch-drag
  resetHoldMs: 1000,    // how long to hold thumb up to reset the view
  lostGraceMs: 300,     // keep the hand "present" this long after tracking drops
  mousePriorityMs: 1500 // gestures pause this long after any mouse activity
};

/* One Euro filter (Casiez, Roussel, Vogel, CHI 2012) */
class OneEuro {
  constructor(minCutoff, beta, dCutoff = 1) { Object.assign(this, { minCutoff, beta, dCutoff }); this.reset(); }
  reset() { this.x = null; this.dx = 0; this.t = null; }
  a(cut, dt) { const tau = 1 / (2 * Math.PI * cut); return 1 / (1 + tau / dt); }
  filter(v, tMs) {
    if (this.x === null) { this.x = v; this.t = tMs; return v; }
    const dt = Math.max((tMs - this.t) / 1000, 1e-3); this.t = tMs;
    this.dx += this.a(this.dCutoff, dt) * ((v - this.x) / dt - this.dx);
    this.x += this.a(this.minCutoff + this.beta * Math.abs(this.dx), dt) * (v - this.x);
    return this.x;
  }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mapTo = (v, [a, b]) => clamp((v - a) / (b - a), 0, 1);

/**
 * @param {object} o
 * @param {HTMLCanvasElement} o.canvas   the 3D canvas
 * @param {(ev:{clientX:number,clientY:number}) => void} o.hoverAt
 * @param {(ev:{clientX:number,clientY:number}) => void} o.clickAt
 * @param {(dx:number, dy:number) => void} o.orbitBy   radians
 * @param {() => void} o.onDragStart
 * @param {() => void} o.resetView
 */
export function setupGestures({ canvas, hoverAt, clickAt, orbitBy, onDragStart, resetView, onActive = () => {} }) {
  const sw = document.getElementById('hgr');
  const state = document.getElementById('hgr-state');
  const win = document.getElementById('hgr-cam');
  const video = document.getElementById('hgr-video');
  const overlay = document.getElementById('hgr-overlay');
  const note = document.getElementById('hgr-note');
  const cursor = document.getElementById('hgr-cursor');
  const octx = overlay.getContext('2d');

  let mp = null, recognizer = null, drawer = null;
  let running = false, starting = false, attempt = 0, lastVideoTime = -1, raf = 0;
  let handActive = false, lostAt = 0, pinch = null, thumbSince = 0, mouseUntil = 0;
  const fx = new OneEuro(CONFIG.minCutoff, CONFIG.beta), fy = new OneEuro(CONFIG.minCutoff, CONFIG.beta);
  const hist = [];

  function setSwitch(on, label) {
    sw.setAttribute('aria-checked', on ? 'true' : 'false');
    state.textContent = label ?? (on ? 'on' : 'off');
  }
  function setNote(t) { note.textContent = t; }

  // ---- mouse priority: real mouse input always wins
  const mouseActive = ev => { if (ev.isTrusted && ev.pointerType !== 'touch') mouseUntil = performance.now() + CONFIG.mousePriorityMs; };
  addEventListener('pointermove', mouseActive, true);
  addEventListener('pointerdown', mouseActive, true);
  addEventListener('wheel', ev => { if (ev.isTrusted) mouseUntil = performance.now() + CONFIG.mousePriorityMs; }, { capture: true, passive: true });

  function releaseHand() {
    handActive = false; pinch = null; thumbSince = 0; lostAt = 0;
    fx.reset(); fy.reset(); hist.length = 0;
    cursor.style.display = 'none';
    octx.clearRect(0, 0, overlay.width, overlay.height);
  }

  function drawCursor(x, y, level, dragging) {
    cursor.style.display = 'block';
    cursor.style.transform = `translate(${x}px, ${y}px) scale(${1 - 0.35 * level})`;
    cursor.style.setProperty('--fill', String(0.1 + 0.7 * level));
    cursor.classList.toggle('drag', !!dragging);
  }

  // A click lands on whatever is under the cursor: a figure in the 3D view, or a button / layer row in a panel.
  function clickPoint(x, y) {
    cursor.style.visibility = 'hidden';
    const el = document.elementFromPoint(x, y);
    cursor.style.visibility = '';
    if (!el || el === canvas) { clickAt({ clientX: x, clientY: y }); return; }
    const target = el.closest('button, a, label, [role="switch"], input, [data-gesture-click]') || el;
    if (target === sw) return; // never switch HGR off by accident with a pinch
    target.click();
  }

  function handle(res, now) {
    octx.clearRect(0, 0, overlay.width, overlay.height);
    const lm = res.landmarks?.[0];
    if (!lm) {
      if (!lostAt) lostAt = now;
      if (handActive && now - lostAt > CONFIG.lostGraceMs) { releaseHand(); hoverAt({ clientX: -1e4, clientY: -1e4 }); }
      setNote('show one hand');
      return;
    }
    lostAt = 0; handActive = true;
    drawer.drawConnectors(lm, mp.GestureRecognizer.HAND_CONNECTIONS, { color: '#111111', lineWidth: 1.5 });
    drawer.drawLandmarks(lm, { color: '#ff6a00', radius: 1.5, lineWidth: 0 });

    const g = res.gestures?.[0]?.[0];
    const gesture = g && g.score > 0.55 ? g.categoryName : 'None';

    // cursor anchor: index + middle knuckles (they barely move when you pinch)
    const ax = (lm[5].x + lm[9].x) / 2, ay = (lm[5].y + lm[9].y) / 2;
    const x = fx.filter(mapTo(1 - ax, CONFIG.zoneX) * innerWidth, now);
    const y = fy.filter(mapTo(ay, CONFIG.zoneY) * innerHeight, now);
    hist.push({ t: now, x, y }); while (hist.length && now - hist[0].t > 400) hist.shift();

    // pinch strength 0..1 fills the cursor ring
    const ratio = dist(lm[4], lm[8]) / dist(lm[0], lm[9]);
    const level = clamp((CONFIG.pinchOff - ratio) / (CONFIG.pinchOff - CONFIG.pinchOn), 0, 1);

    if (!pinch && ratio < CONFIG.pinchOn && gesture !== 'Closed_Fist') {
      const past = hist.find(h => now - h.t <= CONFIG.rewindMs) || { x, y };
      pinch = { t0: now, x0: past.x, y0: past.y, ox: x, oy: y, lx: x, ly: y, drag: false };
    } else if (pinch && ratio > CONFIG.pinchOff) {
      if (!pinch.drag && now - pinch.t0 < CONFIG.clickMaxMs) clickPoint(pinch.x0, pinch.y0);
      pinch = null;
    }

    if (pinch) {
      if (!pinch.drag && Math.hypot(x - pinch.ox, y - pinch.oy) > CONFIG.dragPx) {
        pinch.drag = true; pinch.lx = x; pinch.ly = y; onDragStart();
      }
      if (pinch.drag) orbitBy((x - pinch.lx) * CONFIG.orbitSpeed, (y - pinch.ly) * CONFIG.orbitSpeed);
      pinch.lx = x; pinch.ly = y;
      if (pinch.drag) drawCursor(x, y, 1, true);
      else drawCursor(pinch.x0, pinch.y0, level, false);   // frozen while deciding click vs drag
      setNote(pinch.drag ? 'orbit' : 'pinch');
    } else {
      hoverAt({ clientX: x, clientY: y });
      drawCursor(x, y, level, false);
      setNote(gesture === 'Thumb_Up' ? 'hold to reset' : 'point · pinch to click');
    }

    if (!pinch && gesture === 'Thumb_Up') {
      if (!thumbSince) thumbSince = now;
      else if (now - thumbSince > CONFIG.resetHoldMs) { resetView(); thumbSince = Infinity; setNote('view reset'); }
    } else thumbSince = 0;
  }

  function loop() {
    if (!running) return;
    const now = performance.now();
    if (now < mouseUntil) {
      if (handActive || pinch) releaseHand();
      setNote('mouse in use · paused');
    } else if (video.readyState >= 2 && video.currentTime !== lastVideoTime) {
      lastVideoTime = video.currentTime;
      handle(recognizer.recognizeForVideo(video, now), now);
    }
    raf = requestAnimationFrame(loop);
  }

  async function start() {
    if (running || starting) return;
    starting = true;
    const my = ++attempt; // switching off mid-start cancels this attempt
    setSwitch(true, '…');
    win.hidden = false;
    onActive(true); // camera window open: the scene slides right
    setNote(recognizer ? 'starting camera…' : 'loading model…');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      if (my !== attempt) { stream.getTracks().forEach(t => t.stop()); return; }
      video.srcObject = stream;
      await video.play();
      if (!recognizer) { // the model loads once; switching on again only reopens the camera
        mp = await import(`${MP_URL}/vision_bundle.mjs`);
        const files = await mp.FilesetResolver.forVisionTasks(`${MP_URL}/wasm`);
        recognizer = await mp.GestureRecognizer.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
          runningMode: 'VIDEO', numHands: 1,
        });
        drawer = new mp.DrawingUtils(octx);
      }
      if (my !== attempt) return;
      overlay.width = video.videoWidth; overlay.height = video.videoHeight;
      lastVideoTime = -1; running = true;
      setSwitch(true);
      setNote('point · pinch to click');
      raf = requestAnimationFrame(loop);
    } catch (e) {
      if (my !== attempt) return;
      stopCamera();
      win.hidden = true;
      onActive(false);
      setSwitch(false, 'error');
      sw.title = 'Camera could not start: ' + (e.message || e) + '. Allow camera access in the browser and try again.';
    }
    finally { if (my === attempt) starting = false; }
  }

  function stopCamera() {
    running = false;
    cancelAnimationFrame(raf);
    const s = video.srcObject;
    if (s) s.getTracks().forEach(t => t.stop()); // camera light goes off
    video.srcObject = null;
    releaseHand();
  }

  function stop() {
    attempt++; starting = false;
    stopCamera();
    hoverAt({ clientX: -1e4, clientY: -1e4 });
    win.hidden = true;
    onActive(false);
    setSwitch(false);
  }

  const toggle = () => (running || starting ? stop() : start());
  sw.addEventListener('click', toggle);
  sw.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });

  setSwitch(false); // off by default
  return { start, stop, get running() { return running; } };
}
