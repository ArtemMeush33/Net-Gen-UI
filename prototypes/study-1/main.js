// Organism studies: nine structures on one 3x3 surface. Forms live in structures.js, settings in kit.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CONFIG, ROLES, ORGANS, PROCESSES, V, circle, path, setResolution, setLineScale } from './kit.js';
import { BUILDERS } from './structures.js';

const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
$('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 300);
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: Math.PI * 0.53, minDistance: 3, maxDistance: 90 });

// ------------------------------------------------------------ the nine structures
const structures = BUILDERS.map((build, i) => {
  const s = build();
  s.group.position.set((i % 3 - 1) * CONFIG.spacing, 0, (Math.floor(i / 3) - 1) * CONFIG.spacing);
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
  const seg = circle(2.75, 96);
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r = i % 4 ? 2.81 : 2.9; seg.push(...path([V(Math.cos(a) * 2.75, 0, Math.sin(a) * 2.75), V(Math.cos(a) * r, 0, Math.sin(a) * r)])); }
  seg.push(...path([V(-0.1, 0, 0), V(0.1, 0, 0)]), ...path([V(0, 0, -0.1), V(0, 0, 0.1)]));
  s.base = floorLines(seg, 0.4);
  s.base.position.copy(s.group.position);
  s.label = document.createElement('button');
  s.label.className = 'name';
  s.label.innerHTML = `<i>${s.index + 1}</i>${s.name}`;
  s.label.onclick = () => focus(s.index);
  $('names').appendChild(s.label);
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
  $('title').textContent = i < 0 ? 'Organism studies' : `${i + 1}. ${structures[i].name}`;
  $('idea').textContent = i < 0 ? 'Nine forms of the same project. Click one to look closer.' : structures[i].idea;
  goal = view(i);
  showTag(null); apply();
}
function view(i) {
  const a = camera.aspect, k = Math.max(1, (i < 0 ? 1.5 : 1) / a);
  if (i < 0) { const d = 47 * k, t = V(0, 0.6, 1.3); return { t, p: t.clone().add(V(0, 0.8, 0.72).setLength(d)) }; }
  const t = structures[i].group.position.clone().add(V(0, 2.45, 0));
  return { t, p: t.clone().add(V(0.3, 0.22, 1).setLength(13 * k)) };
}

for (const r in ROLES) {
  const b = document.createElement('button');
  b.textContent = ROLES[r]; b.setAttribute('aria-pressed', 'false');
  b.onclick = () => {
    role = role === r ? null : r; pinned = null; showTag(null);
    document.querySelectorAll('#roles button').forEach(x => x.setAttribute('aria-pressed', String(x === b && !!role)));
    apply();
  };
  $('roles').appendChild(b);
}
$('all').onclick = () => focus(-1);
$('prev').onclick = () => focus((focused + 8) % 9);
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
  if (focused < 0) { if (p) focus(p.structure.index); return; }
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

const clock = new THREE.Clock(), v = V(0, 0, 0);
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
    s.base.visible = focused < 0 || focused === s.index;
    v.set(0, 0, 3.05).add(s.group.position).project(camera);
    s.label.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px, ${(1 - v.y) / 2 * innerHeight}px) translate(-50%, -20%)`;
  });
  renderer.render(scene, camera);
});
window.__proto = { structures, focus, camera, renderer };
