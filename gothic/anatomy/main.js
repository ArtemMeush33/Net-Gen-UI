// Labelled model of a typical cathedral. Names stand in two columns beside the model, like in an architectural drawing.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { PARTS, GROUPS, LEVELS, MERGED, SIDES } from './parts.js';
import { buildModel } from './model.js';
import { buildBasic, buildMedium } from './simple.js';

const CONFIG = {
  ink: '#ffffff', accent: '#f2b632',
  // Detail switch. line, area = opacity; center = height the camera looks at; fit = share of the full height
  detail: {
    basic: { name: 'Basic', build: buildBasic, line: 0.6, area: 0.07, width: 1.3, center: 3.4, fit: 0.78 },
    medium: { name: 'Medium', build: buildMedium, line: 0.5, area: 0.05, width: 1.3, center: 5, fit: 0.86 },
    advanced: { name: 'Advanced', build: buildModel, line: 0.34, area: 0.05, width: 1.1, center: 5.6, fit: 1 },
  },
  firstDetail: 'medium',
  line: { group: 0.8, dimmed: 0.1 }, areaActive: 0.38, guide: 0.13,
  fov: 28, axis: -0.6,
  views: { // direction of the camera, half width and half height that must fit
    '3D': [[0.95, 0.5, 1], 17, 14], 'Front (W)': [[0, 0.02, 1], 14, 12], 'Side (S)': [[1, 0.02, 0], 20.5, 12], Plan: [[0, 1, 0.0001], 14, 21],
  },
};
const $ = id => document.getElementById(id), stage = $('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.appendChild(renderer.domElement);
const canvas = renderer.domElement, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(CONFIG.fov, 1, 1, 400);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, maxPolarAngle: Math.PI * 0.56, minDistance: 14, maxDistance: 220 });
controls.target.set(0, CONFIG.detail[CONFIG.firstDetail].center, CONFIG.axis);

// ------------------------------------------------------------ model and labels
const models = Object.fromEntries(Object.entries(CONFIG.detail).map(([k, d]) => [k, d.build()])), white = new THREE.Color(CONFIG.ink), accent = new THREE.Color(CONFIG.accent);
const svg = $('leaders');
let lang = 'en', group = null, hover = null, picked = null, view = '3D', detail = CONFIG.firstDetail, goal = null;
const toSegments = lines => lines.flatMap(p => p.slice(1).flatMap((q, k) => [...p[k].toArray(), ...q.toArray()]));
const items = PARTS.map((part, i) => ({ ...part, n: i + 1, includes: PARTS.filter(p => MERGED[p.id] === part.id) })).filter(p => !MERGED[p.id]).map(part => {
  const material = new LineMaterial({ color: CONFIG.ink, linewidth: 1.1, transparent: true, opacity: 0, depthWrite: false });
  const fill = new THREE.MeshBasicMaterial({ color: CONFIG.ink, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const sets = {}; // the drawing of this part in each detail level; a part can be missing in a simple one
  for (const k in models) {
    const own = [part, ...part.includes].map(p => models[k][p.id]).filter(Boolean); // the element with its small parts
    if (!models[k][part.id]) continue;
    const m = { lines: own.flatMap(o => o.lines), areas: own.flatMap(o => o.areas), at: models[k][part.id].at };
    const line = new LineSegments2(new LineSegmentsGeometry().setPositions(toSegments(m.lines)), material);
    const floors = m.areas.map(({ pts, y }) => new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0), fill));
    scene.add(line, ...floors);
    sets[k] = { line, floors, at: m.at };
  }
  const label = document.createElement('button');
  label.className = 'label'; label.dataset.state = part.state;
  label.onclick = () => select(it); label.onpointerenter = e => { if (e.pointerType === 'mouse') setHover(it); }; label.onpointerleave = () => setHover(null);
  label.onfocus = () => setHover(it); label.onblur = () => setHover(null);
  $('labels').appendChild(label);
  const leader = document.createElementNS('http://www.w3.org/2000/svg', 'path'), dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  dot.setAttribute('r', 2.5); svg.append(leader, dot);
  const it = { ...part, sets, material, fill, label, leader, dot, side: 0, x: null, y: null };
  Object.values(sets).forEach(s => [s.line, ...s.floors].forEach(o => { o.userData.it = it; }));
  return it;
});
const guides = Object.fromEntries(Object.entries(models).filter(([, m]) => m.guide).map(([k, m]) => {
  const g = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(toSegments(m.guide.lines), 3)), new THREE.LineBasicMaterial({ color: CONFIG.ink, transparent: true, opacity: CONFIG.guide, depthWrite: false }));
  scene.add(g); return [k, g];
}));
// Compass: a letter on the ground at each side, with a short line to the building
const sides = SIDES.map(s => {
  const e = document.createElement('div'); e.className = 'side'; $('labels').before(e);
  return { ...s, e, at: new THREE.Vector3(s.to[0], -0.6, s.to[1]) };
});
scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(SIDES.flatMap(s => [s.from, s.from.map((v, i) => v + (s.to[i] - v) * 0.68)].map(([x, z]) => new THREE.Vector3(x, -0.6, z)))), new THREE.LineBasicMaterial({ color: CONFIG.ink, transparent: true, opacity: 0.45 })));
function compass() {
  v.copy(camera.position).sub(controls.target).normalize();
  const { x, z } = v;
  for (const s of sides) {
    const toward = (x * (Math.abs(s.to[0]) > 1 ? Math.sign(s.to[0]) : 0) + z * (Math.abs(s.to[1]) > 1 ? Math.sign(s.to[1]) : 0)); // -1 = exactly behind the building
    v.copy(s.at).project(camera);
    s.e.style.opacity = toward < -0.97 ? 0 : 1; // the far letter would cover the near one
    s.e.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -50%)`;
  }
}
const STATE = { decided: 'In our interface', idea: 'In our interface', free: 'In our interface' };
function write() {
  items.forEach(it => { it.label.innerHTML = `<b>${it.n}</b><span>${it[lang]}${detail === 'basic' && it.id in LEVELS ? `<em>${lang === 'en' ? 'level' : 'рівень'} ${LEVELS[it.id]}</em>` : ''}</span>`; it.label.setAttribute('aria-label', `${it.n}. ${it[lang]}`); it.w = 0; });
  sides.forEach(s => { s.e.textContent = s[lang]; });
  $('lang').textContent = lang === 'en' ? 'Українською' : 'English';
  apply();
}
const present = it => !!it.sets[detail], shown = it => present(it) && (!group || it.group === group);
function apply() {
  const mark = hover || picked, D = CONFIG.detail[detail];
  for (const it of items) {
    const on = it === mark;
    it.goal = on ? 1 : mark ? CONFIG.line.dimmed * (picked ? 1 : 1.8) : group ? (shown(it) ? CONFIG.line.group : CONFIG.line.dimmed) : D.line;
    it.goalFill = on ? CONFIG.areaActive : mark || it.id === 'bay' ? 0 : D.area;
    it.tint = on ? accent : white;
    if (present(it)) it.sets[detail].line.renderOrder = on ? 2 : 0;
    it.material.linewidth = on ? 2.4 : D.width;
    for (const e of [it.label, it.leader, it.dot]) { e.classList.toggle('on', on); e.classList.toggle('dim', !!mark && !on); e.style.display = shown(it) || on ? '' : 'none'; }
  }
  const c = $('card');
  c.classList.toggle('empty', !mark);
  $('name').textContent = mark ? `${mark.n}. ${mark.en}` : 'Choose a part';
  $('uk').textContent = mark ? mark.uk + (detail === 'basic' ? ` · level ${LEVELS[mark.id] ?? 1}` : '') : '';
  $('what').textContent = mark ? mark.what : 'Click a name or a line in the model. Use the numbers when you talk to Claude: "in 9 we place…"';
  $('has').textContent = mark && mark.includes.length ? `Includes: ${mark.includes.map(p => `${p.en.toLowerCase()} (${p.uk.toLowerCase()})`).join(', ')}` : '';
  $('ours').innerHTML = mark ? `<b data-state="${mark.state}">${STATE[mark.state]}</b> ${mark.ours}` : '';
}
const setHover = it => { if (it !== hover) { hover = it; apply(); } };
function select(it) { picked = it === picked ? null : it; hover = null; if (picked && group && picked.group !== group) setGroup(null); apply(); }

// ------------------------------------------------------------ buttons
const button = (parent, text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = fn; $(parent).appendChild(b); return b; };
const groupButtons = [[null, 'All'], ...Object.entries(GROUPS)].map(([k, t]) => [k, button('groups', t, () => { picked = null; setGroup(k); })]);
function setGroup(k) { group = k; groupButtons.forEach(([g, b]) => b.setAttribute('aria-pressed', String(g === k))); apply(); }
const detailButtons = Object.entries(CONFIG.detail).map(([k, d]) => [k, button('detail', d.name, () => setDetail(k))]);
function setDetail(k) {
  detail = k; hover = null;
  if (picked && !present(picked)) picked = null;
  detailButtons.forEach(([d, b]) => b.setAttribute('aria-pressed', String(d === k)));
  for (const it of items) for (const s in it.sets) [it.sets[s].line, ...it.sets[s].floors].forEach(o => { o.visible = s === k; });
  for (const s in guides) guides[s].visible = s === k;
  groupButtons.forEach(([g, b]) => { b.hidden = !!g && !items.some(it => present(it) && it.group === g); });
  if (group && !items.some(shown)) setGroup(null);
  resize(); write();
  try { localStorage.setItem('cathedral-detail', k); } catch {}
}
const viewButtons = Object.keys(CONFIG.views).map(k => [k, button('views', k, () => setView(k))]);
function setView(k) { view = k; viewButtons.forEach(([v, b]) => b.setAttribute('aria-pressed', String(v === k))); goal = place(k); }
$('lang').onclick = () => { lang = lang === 'en' ? 'uk' : 'en'; write(); };
const step = d => { const list = items.filter(shown), i = list.indexOf(picked); picked = list[(i + d + list.length + (i < 0 && d < 0 ? 1 : 0)) % list.length]; hover = null; apply(); };
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
addEventListener('keydown', e => { if (e.key === 'Escape') { picked = null; apply(); } if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });

const small = () => innerWidth < (detail === 'advanced' ? 760 : 560); // too narrow for names: numbers only
const frame = () => small() ? { side: 14, top: 110, bottom: 190 } : { side: Math.min(200, innerWidth * 0.17), top: 78, bottom: 160 }; // free space around the model
function place(k) { // camera position, measured from the point it looks at
  const [d, w, full] = CONFIG.views[k], h = k === 'Plan' ? full : full * CONFIG.detail[detail].fit, f = frame(), tan = Math.tan(CONFIG.fov * Math.PI / 360);
  const dist = Math.max(h * innerHeight / Math.max(200, innerHeight - f.top - f.bottom), w * innerHeight / Math.max(200, innerWidth - 2 * f.side)) / tan;
  return new THREE.Vector3(...d).normalize().multiplyScalar(dist);
}

// ------------------------------------------------------------ pointing at the model
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
ray.params.Line2 = { threshold: 6 };
function pick(e) { // lines first, then the floor of a space
  mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  ray.setFromCamera(mouse, camera);
  const list = items.filter(shown), hit = ray.intersectObjects(list.map(i => i.sets[detail].line), false).filter(h => detail !== 'advanced' || h.object.userData.it.id !== 'bay')[0]
    || ray.intersectObjects(list.filter(i => i.group === 'space').flatMap(i => i.sets[detail].floors), false)[0];
  return hit ? hit.object.userData.it : null;
}
let down = null;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointermove', e => {
  if (e.buttons) { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) { goal = null; } return; }
  if (e.pointerType !== 'mouse') return;
  const p = pick(e); canvas.style.cursor = p ? 'pointer' : 'grab'; if (!picked) setHover(p);
});
canvas.addEventListener('pointerleave', () => setHover(null));
canvas.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) <= 6) { const p = pick(e); if (p !== picked) select(p); else select(picked); } });
canvas.addEventListener('wheel', () => { goal = null; }, { passive: true });

// ------------------------------------------------------------ label columns
const v = new THREE.Vector3();
function layout(snap) {
  const f = frame(), W = innerWidth, Hh = innerHeight, phone = small(), list = items.filter(i => i.label.style.display !== 'none');
  for (const it of list) { v.copy(it.sets[detail].at).project(camera); it.px = (v.x + 1) / 2 * W; it.py = (1 - v.y) / 2 * Hh; if (!it.w) it.w = it.label.offsetWidth; }
  if (phone) {
    for (const it of list) { it.x = it.px - it.w / 2; it.y = it.py; }
  } else {
    // The left half of the anchors goes to the left column. A small bias keeps labels from jumping between the sides
    const byX = [...list].sort((a, b) => (a.px + a.side * 40) - (b.px + b.side * 40)), mid = Math.ceil(byX.length / 2);
    byX.forEach((it, i) => { it.side = i < mid ? -1 : 1; });
    for (const s of [-1, 1]) {
      const col = list.filter(i => i.side === s).sort((a, b) => a.py - b.py), y0 = f.top + 12, y1 = W < 1000 ? Hh - f.bottom : Hh - 24, gap = Math.min(27, (y1 - y0) / Math.max(1, col.length - 1));
      let y = -1e9; col.forEach(it => { y = it.ty = Math.max(it.py, y + gap, y0); });
      y = y1 + gap; for (let i = col.length - 1; i >= 0; i--) { y = col[i].ty = Math.min(col[i].ty, y - gap); }
      for (const it of col) {
        const tx = s < 0 ? 16 : W - 16 - it.w, k = snap || it.x === null ? 1 : 0.2;
        it.x = it.x === null ? tx : it.x + (tx - it.x) * k; it.y = it.y === null ? it.ty : it.y + (it.ty - it.y) * k;
      }
    }
  }
  for (const it of list) {
    it.label.style.transform = `translate(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px) translateY(-50%)`;
    const hidden = phone ? 'none' : '';
    it.leader.style.display = it.dot.style.display = hidden;
    if (phone) continue;
    const lx = it.side < 0 ? it.x + it.w + 4 : it.x - 4, ex = lx + (it.side < 0 ? 14 : -14);
    it.leader.setAttribute('d', `M${lx.toFixed(1)} ${it.y.toFixed(1)}H${ex.toFixed(1)}L${it.px.toFixed(1)} ${it.py.toFixed(1)}`);
    it.dot.setAttribute('cx', it.px.toFixed(1)); it.dot.setAttribute('cy', it.py.toFixed(1));
  }
}

// ------------------------------------------------------------ loop
function resize() {
  document.body.classList.toggle('phone', small());
  camera.aspect = innerWidth / innerHeight;
  const f = frame(); camera.setViewOffset(innerWidth, innerHeight, 0, (f.bottom - f.top) / 2, innerWidth, innerHeight); // model in the middle of the free space
  camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  items.forEach(i => { i.material.resolution.set(innerWidth, innerHeight); i.w = 0; });
  goal = place(view);
}
addEventListener('resize', resize);
setGroup(null); setView('3D');
let saved = null; try { saved = localStorage.getItem('cathedral-detail'); } catch {}
setDetail(CONFIG.detail[saved] ? saved : CONFIG.firstDetail);
controls.target.y = CONFIG.detail[detail].center; camera.position.copy(goal).add(controls.target);
const clock = new THREE.Clock(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, a = new THREE.Spherical(), b = new THREE.Spherical();
let first = true;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), f = 1 - Math.exp(-dt * 10);
  if (goal) { // turn around the building instead of flying through it
    a.setFromVector3(v.copy(camera.position).sub(controls.target)); b.setFromVector3(goal);
    if (view === 'Plan') b.theta = 0;
    const k = calm ? 1 : 1 - Math.exp(-dt * 5), turn = Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta));
    a.theta += turn * k; a.phi += (b.phi - a.phi) * k; a.radius += (b.radius - a.radius) * k; a.makeSafe();
    camera.position.setFromSpherical(a).add(controls.target);
    if (Math.abs(turn) + Math.abs(a.phi - b.phi) < 0.001 && Math.abs(a.radius - b.radius) < 0.05) goal = null;
  }
  const lift = (CONFIG.detail[detail].center - controls.target.y) * (calm ? 1 : f); controls.target.y += lift; camera.position.y += lift;
  controls.update();
  for (const it of items) {
    it.material.opacity += (it.goal - it.material.opacity) * f; it.material.color.lerp(it.tint, f);
    it.fill.opacity += (it.goalFill - it.fill.opacity) * f; it.fill.color.lerp(it.tint, f);
  }
  renderer.render(scene, camera);
  layout(first); compass(); first = false;
});
window.__anatomy = { items, setDetail, select, setView, setGroup };
