// Organism studies: nine structures on one 3x3 surface. Forms live in structures.js, settings in kit.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CONFIG, ROLES, ORGANS, PROCESSES, V, circle, path, setResolution, setLineScale } from './kit.js';
import { BUILDERS } from './structures.js';
import { FORM_NAMES } from './assessment/layouts.js';
import { METRICS } from './assessment/metrics.js';
import { PROJECTS } from './assessment/projects.js';

const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
$('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 600);
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: Math.PI * 0.53, minDistance: 3, maxDistance: 260 });

// ------------------------------------------------------------ the nine structures
const BACK = -1.0; // structures stand towards the back of their square; the front strip holds number and scores
const structures = BUILDERS.map((build, i) => {
  const s = build();
  s.group.position.set((i % 3 - 1) * CONFIG.spacing, 0, (Math.floor(i / 3) - 1) * CONFIG.spacing + BACK);
  s.group.scale.setScalar(0.8);
  s.index = i;
  scene.add(s.group);
  return s;
});
const elements = structures.flatMap(s => s.elements);
const hits = elements.filter(e => e.hit).map(e => e.hit);

// The surface: a fine grid, and a round base under each structure
const floorMats = [];
function floorLines(seg, opacity) {
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  const m = new THREE.LineBasicMaterial({ color: CONFIG.white, transparent: true, opacity, depthWrite: false });
  floorMats.push(m);
  const l = new THREE.LineSegments(g, m);
  scene.add(l);
  return l;
}
let grid;
{
  const h = CONFIG.spacing * 1.5, seg = [];
  for (let i = 0; i <= 3; i++) { const x = -h + i * CONFIG.spacing; seg.push(...path([V(x, 0, -h), V(x, 0, h)]), ...path([V(-h, 0, x), V(h, 0, x)])); }
  grid = floorLines(seg, 0.22);
}
structures.forEach(s => {
  const seg = circle(2.3, 96);
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r = i % 4 ? 2.36 : 2.45; seg.push(...path([V(Math.cos(a) * 2.3, 0, Math.sin(a) * 2.3), V(Math.cos(a) * r, 0, Math.sin(a) * r)])); }
  seg.push(...path([V(-0.1, 0, 0), V(0.1, 0, 0)]), ...path([V(0, 0, -0.1), V(0, 0, 0.1)]));
  s.base = floorLines(seg, 0.4);
  s.base.position.copy(s.group.position);
  s.floorHit = new THREE.Mesh(new THREE.PlaneGeometry(CONFIG.spacing, CONFIG.spacing).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ visible: false }));
  s.floorHit.position.copy(s.group.position).setZ(s.group.position.z - BACK);
  s.floorHit.userData.i = s.index;
  scene.add(s.floorHit);
});

// ------------------------------------------------------------ number and scores, written on the floor of each square
// Scores come from assessment/results.json: the average of all eight project types
const { scores } = await (await fetch('./assessment/results.json')).json();
const mean = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
const rows = structures.map((s, i) => { // [label, value] pairs, overall score last
  const all = PROJECTS.map(p => scores[p.id][FORM_NAMES[i]]);
  return [...Object.entries(METRICS).map(([k, m]) => [m.name, mean(all.map(x => x.metrics[k]).filter(x => x !== null))]), ['Overall', mean(all.map(x => x.score))]];
});
const bestOf = rows[0].map((_, k) => Math.max(...rows.map(r => r[k][1])));
const STRIP = { w: 8.9, h: 3.05, px: 210 }; // size in scene units, pixels per unit
await Promise.race([Promise.all(['400', '700'].map(w => document.fonts.load(`${w} 40px "JetBrains Mono"`))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
structures.forEach((s, i) => {
  const cv = document.createElement('canvas'), u = STRIP.px, g = cv.getContext('2d');
  cv.width = STRIP.w * u; cv.height = STRIP.h * u;
  const text = (t, x, y, size, weight = 400, align = 'left', color = '#fff') => { g.font = `${weight} ${size * u}px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace`; g.textAlign = align; g.fillStyle = color; g.fillText(t, x * u, y * u); };
  text('Experiment', 0.1, 0.42, 0.3);
  text(String(i + 1), 0.02, 2.85, 2.9, 700);
  rows[i].forEach(([name, v], k) => {
    const x = k < 4 ? 2.3 : 5.7, y = 0.42 + (k % 4) * 0.77, w = 3.05, top = v === bestOf[k];
    text(name, x, y, 0.32, k === 7 ? 700 : 400);
    if (top) { const bw = 0.1 + String(v).length * 0.21; g.fillStyle = '#fff'; g.fillRect((x + w - bw) * u, (y - 0.32) * u, bw * u, 0.42 * u); } // best of the nine
    text(String(v), x + w - 0.05, y, 0.34, 700, 'right', top ? '#12322a' : '#fff');
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x * u, (y + 0.15) * u, w * u, 0.07 * u);
    g.fillStyle = '#fff'; g.fillRect(x * u, (y + 0.15) * u, w * v / 100 * u, 0.07 * u);
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  s.strip = new THREE.Mesh(new THREE.PlaneGeometry(STRIP.w, STRIP.h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.strip.position.copy(s.floorHit.position).add(V(0, 0.005, CONFIG.spacing / 2 - STRIP.h / 2 - 0.22));
  scene.add(s.strip);
});

// ------------------------------------------------------------ state: focused structure, highlighted role, hovered element
let focused = -1, role = null, hover = null, pinned = null, goal = null;

function apply() {
  const mark = pinned || hover;
  for (const e of elements) {
    let on = true;
    if (focused >= 0 && e.structure.index !== focused) on = null;
    else if (mark) on = e.structure !== mark.structure ? true : related(mark, e);
    else if (role) on = e.role === role;
    e.goal = on === null ? 0 : on ? 1 : CONFIG.dimOpacity;
  }
}
// What belongs together: a process with its person and its organ, and the other way round
function related(a, b) {
  if (a === b) return true;
  const isOrgan = e => e.role === 'organ', people = ['business', 'user', 'ai'];
  const pair = (p, x) => p.by && ((isOrgan(x) && ORGANS[p.organ] === x.name) || x.role === p.by);
  const plug = (x, o) => x.organOf === o.name; // third-party service and the organ it serves
  const owner = (o, x) => isOrgan(o) && PROCESSES.some(p => ORGANS[p.organ] === o.name && p.by === x.role);
  return !!(pair(a, b) || pair(b, a) || plug(a, b) || plug(b, a) || owner(a, b) || owner(b, a) || (people.includes(a.role) && a.role === b.role));
}

function focus(i) {
  focused = i; pinned = hover = null;
  document.body.classList.toggle('focused', i >= 0);
  $('title').textContent = i < 0 ? 'Nine experiments' : `Experiment ${i + 1}`;
  $('idea').textContent = i < 0 ? 'The same project, arranged in nine ways. Click a square to look closer.' : structures[i].idea;
  goal = view(i);
  showTag(null); apply();
}
function view(i) {
  const a = camera.aspect, k = i < 0 ? (a < 1.1 ? 1.08 / a : Math.max(1, 1.45 / a)) : Math.max(1, 1.05 / a);
  if (i < 0) { const d = 52 * k, t = V(0, 0.6, 1.1); return { t, p: t.clone().add(V(0, 0.83, 0.56).setLength(d)) }; }
  const t = structures[i].group.position.clone().add(V(0, 0.75, 1.5));
  return { t, p: t.clone().add(V(0.08, 0.62, 1).setLength(16.5 * k)) };
}

const RING = '<circle r="8"/>'; // small pictures of each sphere pattern
const ICON = {
  core: `${RING}<path d="M-8 0 0-8 8 0 0 8ZM-8 0H8M0-8V8M-5.7-5.7 5.7 5.7M5.7-5.7-5.7 5.7"/>`, organ: `${RING}<ellipse rx="8" ry="3"/><ellipse rx="3" ry="8"/>`,
  addon: '<circle r="4"/><ellipse rx="9" ry="4" transform="rotate(-20)"/>', business: `${RING}<path d="M-8 0H8M-7-4H7M-7 4H7"/>`,
  user: `${RING}<path d="M0-8V8"/><ellipse rx="4" ry="8"/>`, ai: '<circle r="8" fill="currentColor"/>', process: '<path d="M-9 0H9"/><circle r="4"/>',
};
for (const r in ROLES) {
  const b = document.createElement('button');
  b.innerHTML = `<svg viewBox="-10 -10 20 20" aria-hidden="true">${ICON[r]}</svg>${ROLES[r]}`; b.setAttribute('aria-pressed', 'false');
  b.onclick = () => {
    role = role === r ? null : r; pinned = null; showTag(null);
    document.querySelectorAll('#roles button').forEach(x => x.setAttribute('aria-pressed', String(x === b && !!role)));
    apply();
  };
  $('roles').appendChild(b);
}
$('all').onclick = () => focus(-1);
$('prev').onclick = () => focus((Math.max(focused, 0) + 8) % 9);
$('next').onclick = () => focus((focused + 1) % 9);
addEventListener('keydown', e => {
  if (e.key === 'Escape') focus(-1);
  if (focused >= 0 && e.key === 'ArrowRight') focus((focused + 1) % 9);
  if (focused >= 0 && e.key === 'ArrowLeft') focus((focused + 8) % 9);
});

// ------------------------------------------------------------ hover and click
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
function pick(ev) {
  mouse.set(ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2);
  ray.setFromCamera(mouse, camera);
  const found = ray.intersectObjects(hits, false).map(h => ({ e: h.object.userData.el, d: h.distance }))
    .filter(h => focused < 0 || h.e.structure.index === focused);
  if (!found.length) return null;
  // in the same structure, solids win over thin process lines, and both win over a big core in front of them
  const s = found[0].e.structure, rank = e => e.role === 'process' ? 1 : e.role === 'core' ? 2 : 0;
  return found.filter(h => h.e.structure === s).sort((a, b) => rank(a.e) - rank(b.e) || a.d - b.d)[0].e;
}
const WHO = { business: 'Business', user: 'User', ai: 'AI' };
function showTag(e, ev) {
  $('tag').style.display = e ? 'block' : 'none';
  if (!e) return;
  $('tag').innerHTML = `<b>${e.name}</b><span>${e.by ? `Process: ${WHO[e.by]} → ${ORGANS[e.organ]}` : `${e.role in WHO ? 'Person' : ROLES[e.role].replace(/s$/, '')}: ${e.note}`}</span>`.replace('Person: ', '').replace('<span>Core: keeps', '<span>Keeps');
  const w = $('tag').offsetWidth, h = $('tag').offsetHeight;
  $('tag').style.transform = `translate(${Math.max(8, Math.min(ev.clientX + 16, innerWidth - w - 8))}px, ${Math.max(8, Math.min(ev.clientY + 16, innerHeight - h - 60))}px)`;
}
let down = null;
const el = renderer.domElement;
el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; goal = null; });
el.addEventListener('pointermove', e => {
  if (e.buttons || e.pointerType === 'touch' || pinned) return;
  const p = pick(e);
  el.style.cursor = p ? 'pointer' : 'grab';
  showTag(p, e);
  if (p !== hover) { hover = p; apply(); }
});
el.addEventListener('pointerleave', () => { if (!pinned) { hover = null; showTag(null); apply(); } });
el.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  const p = pick(e);
  if (focused < 0) { // anywhere in the square works
    const f = ray.intersectObjects(structures.map(s => s.floorHit))[0];
    if (p) focus(p.structure.index); else if (f) focus(f.object.userData.i);
    return;
  }
  pinned = p === pinned ? null : p; hover = null;
  showTag(pinned, e); apply();
});
el.addEventListener('wheel', () => { goal = null; }, { passive: true });

// ------------------------------------------------------------ loop
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
function resize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); setResolution(innerWidth, innerHeight);
}
addEventListener('resize', () => { resize(); goal = view(focused); });
resize(); focus(-1);
camera.position.copy(goal.p); controls.target.copy(goal.t);

const clock = new THREE.Clock();
let time = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  time += still ? 0 : dt;
  if (goal) {
    const k = 1 - Math.exp(-dt * 4.5);
    camera.position.lerp(goal.p, k); controls.target.lerp(goal.t, k);
    if (camera.position.distanceTo(goal.p) < 0.01) goal = null;
  }
  controls.update();
  setLineScale(THREE.MathUtils.clamp(15 / camera.position.distanceTo(controls.target), 0.32, 1));
  structures.forEach(s => {
    s.group.visible = s.elements.some(e => e.level > 0.01);
    if (!s.group.visible && s.elements[0].goal === 0) return;
    s.body.rotation.y = time * CONFIG.spin;
    s.update(time + s.index * 0.37);
  });
  const f = 1 - Math.exp(-dt * 9);
  for (const e of elements) {
    if (Math.abs(e.level - e.goal) < 0.002 && e.shown === e.goal) continue;
    e.level += (e.goal - e.level) * f; if (Math.abs(e.level - e.goal) < 0.002) e.level = e.shown = e.goal;
    e.mats.forEach(x => { x.m.opacity = x.base * e.level; });
  }
  grid.visible = focused < 0;
  structures.forEach(s => {
    s.base.visible = s.strip.visible = focused < 0 || focused === s.index;
  });
  renderer.render(scene, camera);
});
window.__proto = { structures, focus, camera, renderer };
