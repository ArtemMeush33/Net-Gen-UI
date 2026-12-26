// Nine compositions on one 3x3 grid. The page says which study to show (data-study on <body>). Click a square to look closer, then a column to see what belongs to it.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CONFIG, V, ring, setLines } from './kit.js';
const { BUILDERS, TEXT, VIEW } = await import(new URL(document.body.dataset.study, document.baseURI));

const $ = id => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
$('stage').appendChild(renderer.domElement);
const canvas = renderer.domElement, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, maxPolarAngle: Math.PI * 0.52, minDistance: 3, maxDistance: 200 });

// ------------------------------------------------------------ grid
const S = VIEW.spacing || CONFIG.spacing, H = S * 1.5, floor = new THREE.Group();
scene.add(floor);
const squares = [];
const compositions = BUILDERS.map((build, i) => {
  const c = build();
  c.index = i;
  c.group.position.set((i % 3 - 1) * S, 0, (Math.floor(i / 3) - 1) * S);
  scene.add(c.group);
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ visible: false }));
  sq.position.copy(c.group.position); sq.userData.i = i;
  scene.add(sq); squares.push(sq);
  // The number, written on the floor in the front left corner
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  cv.width = 512; cv.height = 256;
  Object.assign(g, { font: '500 190px ui-monospace, Menlo, Consolas, monospace', fillStyle: '#fff', textAlign: 'left', textBaseline: 'alphabetic' });
  g.fillText(TEXT.number(i), 20, 220);
  const map = new THREE.CanvasTexture(cv); map.anisotropy = 8;
  const n = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.75, depthWrite: false }));
  n.position.copy(c.group.position).add(V(-S / 2 + 1.8, 0, S / 2 - 0.95));
  floor.add(n);
  return c;
});
{
  const pts = [];
  for (let i = 0; i <= 3; i++) { const x = -H + i * S; pts.push(V(x, 0, -H), V(x, 0, H), V(-H, 0, x), V(H, 0, x)); }
  floor.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: CONFIG.ink, transparent: true, opacity: 0.16 })));
}
const elements = compositions.flatMap(c => c.elements), hits = elements.filter(e => e.hit).map(e => e.hit);

// ------------------------------------------------------------ state
let focused = -1, hover = null, picked = null, goal = null;
const white = new THREE.Color(CONFIG.ink), same = (a, b) => a === b || (a.composition === b.composition && a.part !== null && a.part === b.part);

function apply() {
  const mark = picked || hover;
  for (const e of elements) {
    const own = mark && same(mark, e);
    e.goal = focused >= 0 && e.composition.index !== focused ? 0
      : e.thread ? (own ? 0.8 : 0)
      : own ? 1 : picked ? e.base * CONFIG.dim * (e.kind === 'frame' ? 1.6 : 1) : e.base;
    e.tint = own && e.part !== null ? new THREE.Color(CONFIG.partColors[e.part]) : white;
  }
  $('part').textContent = mark ? mark.data.name : '';
  $('what').textContent = mark ? mark.data.description : '';
}
const wide = () => Math.max(1, 1.02 / camera.aspect);
function overview() { const t = V(0, 1.6, 0), k = Math.max(1, 1.12 / camera.aspect); return { t, p: t.clone().add(V(...VIEW.overview).setLength(53 * k * S / CONFIG.spacing)) }; }
function closeUp(i) { const t = compositions[i].group.position.clone().setY(2.55); return { t, p: t.clone().add(V(...VIEW.closeUp).setLength((VIEW.distance || 15.5) * wide())) }; }
function columnView(e) { // the camera turns around the axis until the column is in front, a little to the side
  const c = e.composition.group.position, foot = e.line.geometry.attributes.instanceStart, x = foot.getX(0) + CONFIG.foot, z = foot.getZ(0) + CONFIG.foot;
  const a = Math.atan2(x, z) + 0.45, t = c.clone().add(V(x * 0.25, 2.4, z * 0.25));
  return { t, p: t.clone().add(V(Math.sin(a), 0.3, Math.cos(a)).setLength(14 * wide())) };
}
function focus(i) {
  focused = i; hover = picked = null;
  document.body.classList.toggle('focused', i >= 0);
  $('title').textContent = i < 0 ? TEXT.all : TEXT.one(i);
  $('idea').textContent = i < 0 ? TEXT.intro : compositions[i].idea;
  goal = i < 0 ? overview() : closeUp(i);
  apply();
}
function select(e) {
  const was = picked;
  picked = e && e !== picked ? e : null; hover = null;
  const column = picked && picked.part !== null && picked.composition.elements.find(x => x.kind === 'column' && x.part === picked.part);
  if (column) goal = columnView(column); else if (was && !picked) goal = closeUp(focused);
  apply();
}
const step = d => focus(((focused < 0 ? (d > 0 ? -1 : 0) : focused) + d + 9) % 9);
$('all').onclick = () => focus(-1); $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (picked) select(null); else focus(-1); }
  if (e.key === 'ArrowRight') step(1);
  if (e.key === 'ArrowLeft') step(-1);
});

// ------------------------------------------------------------ hover and click
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
function pick(ev) { // columns win over windows and the rose behind or in front of them
  mouse.set(ev.clientX / innerWidth * 2 - 1, 1 - ev.clientY / innerHeight * 2);
  ray.setFromCamera(mouse, camera);
  if (focused < 0) return null;
  const found = ray.intersectObjects(hits, false).filter(h => h.object.userData.el.composition.index === focused).map(h => h.object.userData.el);
  return found.find(e => e.kind === 'column') || found[0] || null;
}
let down = null;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
canvas.addEventListener('pointermove', e => {
  if (e.buttons) { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) goal = null; return; }
  if (e.pointerType === 'touch') return;
  const p = pick(e);
  canvas.style.cursor = p || focused < 0 ? 'pointer' : 'grab';
  if (!picked && p !== hover) { hover = p; apply(); }
});
canvas.addEventListener('pointerleave', () => { if (hover) { hover = null; apply(); } });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  const p = pick(e);
  if (focused >= 0) { if (p || picked) select(p); return; }
  const f = ray.intersectObjects(squares)[0];
  if (f) focus(f.object.userData.i);
});
canvas.addEventListener('wheel', () => { goal = null; }, { passive: true });

// ------------------------------------------------------------ loop
function resize() { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); }
addEventListener('resize', () => { resize(); if (!picked) goal = focused < 0 ? overview() : closeUp(focused); });
resize(); focus(-1);
camera.position.copy(goal.p); controls.target.copy(goal.t);

const clock = new THREE.Clock(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (goal) {
    const k = calm ? 1 : 1 - Math.exp(-dt * 4.5);
    camera.position.lerp(goal.p, k); controls.target.lerp(goal.t, k);
    if (camera.position.distanceTo(goal.p) < 0.01) goal = null;
  }
  controls.update();
  setLines(innerWidth, innerHeight, THREE.MathUtils.clamp(17 / camera.position.distanceTo(controls.target), 0.55, 1));
  const f = 1 - Math.exp(-dt * 9);
  for (const e of elements) {
    e.material.opacity += (e.goal - e.material.opacity) * f;
    e.material.color.lerp(e.tint, f);
    e.line.visible = e.material.opacity > 0.004;
    if (e.fill) { e.fill.opacity = e.material.opacity / e.base * CONFIG.moduleFill; e.fill.visible = e.line.visible; }
  }
  floor.visible = focused < 0;
  renderer.render(scene, camera);
});
window.__study = { compositions, focus, select, camera };
