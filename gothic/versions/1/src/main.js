// Cathedral: rose window (project core), flying buttresses (third-party services), foundation.
// Self-contained: never import from Platonic Solids or from prototypes.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { CONFIG } from './config.js';
import { layoutRose, circle } from './rose.js';
import { layoutSupports } from './supports.js';

const data = await fetch(CONFIG.dataUrl).then(r => r.json());
const services = data.components.filter(c => c.type === 'Third-party');
const cells = layoutRose(data);
const supports = layoutSupports(services, cells);
const items = Object.fromEntries([...cells, ...supports].map(i => [i.id, i]));

const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.background);
const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, 0.1, 300);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(...CONFIG.camera.target);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.52; // stay above the foundation
controls.minDistance = 6;

// ---------------------------------------------------------------- helpers
const lineMaterials = [];
function drawLines(points, color, width, parent = scene) {
  const material = new LineMaterial({ color, linewidth: width });
  lineMaterials.push(material);
  const object = new LineSegments2(new LineSegmentsGeometry().setPositions(points.flatMap(p => [p.x, p.y, p.z ?? 0])), material);
  parent.add(object);
  return object;
}
const loop = pts => pts.flatMap((p, i) => [p, pts[(i + 1) % pts.length]]);

// ---------------------------------------------------------------- rose window and its light on the foundation
const targets = []; // everything that can be hovered
const rose = new THREE.Group();
rose.position.y = CONFIG.rose.centerY;
const light = new THREE.Group(); // same windows, laid on the foundation: a point at height y falls to z = y * light
light.matrixAutoUpdate = false;
light.matrix.set(1, 0, 0, 0, 0, 0, 0, 0.01, 0, CONFIG.light, 0, CONFIG.rose.centerY * CONFIG.light, 0, 0, 0, 1);
scene.add(rose, light);

for (const cell of cells) {
  const geometry = new THREE.ShapeGeometry(new THREE.Shape(cell.outline));
  const material = () => new THREE.MeshBasicMaterial({ color: cell.color, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  cell.glass = new THREE.Mesh(geometry, material());
  cell.glass.userData.id = cell.id;
  cell.glow = new THREE.Mesh(geometry, material());
  rose.add(cell.glass);
  if (cell.kind !== 'core') light.add(cell.glow);
  targets.push(cell.glass);
}
drawLines(cells.flatMap(c => loop(c.outline)), CONFIG.ink, CONFIG.line.thin, rose);
drawLines(CONFIG.rose.rim.flatMap(r => loop(circle(r))), CONFIG.ink, CONFIG.line.main, rose);

// ---------------------------------------------------------------- supports
const hidden = new THREE.MeshBasicMaterial({ visible: false });
for (const s of supports) {
  s.lines = drawLines(s.segments, CONFIG.ink, CONFIG.line.thin);
  const pier = new THREE.Mesh(new THREE.BoxGeometry(0.9, s.height + CONFIG.supports.pinnacle, 0.9), hidden);
  pier.position.set(s.foot.x, (s.height + CONFIG.supports.pinnacle) / 2, s.foot.z);
  const from = new THREE.Vector3(s.foot.x, s.height - 0.4, s.foot.z);
  const flyer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, from.distanceTo(s.at)), hidden);
  flyer.position.copy(from).lerp(s.at, 0.5);
  flyer.lookAt(s.at);
  for (const m of [pier, flyer]) { m.userData.id = s.id; scene.add(m); targets.push(m); }
}

// ---------------------------------------------------------------- foundation
const f = CONFIG.foundation;
const halfWidth = Math.max(...supports.map(s => Math.abs(s.foot.x))) + f.margin;
const slab = new THREE.EdgesGeometry(new THREE.BoxGeometry(halfWidth * 2, f.height, f.front - f.back));
slab.translate(0, -f.height / 2, (f.front + f.back) / 2);
const p3 = slab.attributes.position;
drawLines(Array.from({ length: p3.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p3, i)), CONFIG.ink, CONFIG.line.main);

// ---------------------------------------------------------------- relations: what lights up together
const calls = data.components.flatMap(c => c.calls.map(to => [c.id, to]));
function related(id) {
  const item = items[id];
  if (item.kind === 'core') return null; // the centre shows the whole project
  const own = item.kind === 'part' ? data.components.filter(c => c.part === id).map(c => c.id) : [id];
  const pairs = calls.filter(([a, b]) => own.includes(a) || own.includes(b));
  return { ids: new Set([id, ...own, ...pairs.flat()]), pairs };
}

const links = new THREE.Group();
rose.add(links);
function showLinks(pairs) {
  for (const l of links.children) { l.geometry.dispose(); l.material.dispose(); lineMaterials.splice(lineMaterials.indexOf(l.material), 1); }
  links.clear();
  for (const [a, b] of pairs) {
    if (items[b].kind === 'service') continue; // the buttress itself shows this relation
    const p = new THREE.Vector3(...items[a].center, 0.03), q = new THREE.Vector3(...items[b].center, 0.03);
    const mid = p.clone().lerp(q, 0.5).setZ(0.8 + p.distanceTo(q) * 0.35);
    const pts = new THREE.QuadraticBezierCurve3(p, mid, q).getPoints(28);
    drawLines(pts.slice(1).flatMap((x, i) => [pts[i], x]), CONFIG.ink, CONFIG.line.link, links);
  }
  resizeLines();
}

let hovered = null, selected = null, shown;
function update() {
  const id = hovered ?? selected;
  if (id === shown) return;
  shown = id;
  const rel = id ? related(id) : null;
  for (const c of cells) {
    const o = c.kind === 'core' ? 0.9 : !rel ? CONFIG.glass.normal : rel.ids.has(c.id) ? CONFIG.glass.active : CONFIG.glass.dimmed;
    c.glass.material.opacity = o;
    c.glow.material.opacity = o * CONFIG.floorLight;
  }
  for (const s of supports) {
    const on = !rel || rel.ids.has(s.id);
    s.lines.material.color.set(on ? CONFIG.ink : CONFIG.faint);
    s.lines.material.linewidth = rel && on ? CONFIG.line.main : CONFIG.line.thin;
  }
  for (const l of labels) {
    l.el.classList.toggle('dim', !!rel && !rel.ids.has(l.id));
    l.el.classList.toggle('on', !!rel && rel.ids.has(l.id));
  }
  showLinks(rel ? rel.pairs : []);
  showInfo(id);
}

// ---------------------------------------------------------------- labels and info panel
const labels = [];
function label(id, text, point, color, side = 0) { // side: -1 = text ends at the point, 0 = centred, 1 = text starts there
  const el = document.createElement('div');
  el.className = 'label';
  el.textContent = text;
  if (color) el.style.setProperty('--dot', color); else el.classList.add('plain');
  document.body.append(el);
  labels.push({ id, el, point, shift: (side - 1) * 50 });
}
for (const c of cells) if (c.kind === 'part') {
  const r = CONFIG.rose.rim[1] + 0.35, side = Math.sign(Math.round(Math.cos(c.angle) * 10));
  label(c.id, c.data.name, new THREE.Vector3(Math.cos(c.angle) * r, CONFIG.rose.centerY + Math.sin(c.angle) * r, 0), c.color, side);
}
for (const s of supports) label(s.id, s.data.name, new THREE.Vector3(s.foot.x, s.height + CONFIG.supports.pinnacle + 0.3, s.foot.z));

const info = document.getElementById('info');
function showInfo(id) {
  const item = items[id ?? 'core'], d = item.data;
  const partName = p => data.parts.find(x => x.id === p).name;
  const kind = {
    core: () => d.kind,
    part: () => 'Part of the product',
    component: () => partName(item.part),
    service: () => `Third-party service, supports ${partName(item.part)}`,
  }[item.kind]();
  const row = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el; };
  info.replaceChildren(row('h2', d.name), row('p', kind), row('p', d.description));
  if (d.health && d.health !== 'Healthy') info.append(row('strong', d.health));
}

// ---------------------------------------------------------------- pointer
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
function pick(e) {
  mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  ray.setFromCamera(mouse, camera);
  return ray.intersectObjects(targets)[0]?.object.userData.id ?? null;
}
const canvas = renderer.domElement;
let down = null;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; hovered = null; });
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || e.buttons) return;
  hovered = pick(e);
  canvas.style.cursor = hovered ? 'pointer' : '';
  update();
});
canvas.addEventListener('pointerleave', () => { hovered = null; update(); });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; // it was a drag
  const id = pick(e);
  selected = id === selected || id === 'core' ? null : id;
  hovered = null;
  update();
});

// ---------------------------------------------------------------- view
function resizeLines() { for (const m of lineMaterials) m.resolution.set(innerWidth, innerHeight); }
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  resizeLines();
}
function fit() { // start far enough away to see the whole structure on any screen
  const tan = Math.tan(CONFIG.camera.fov * Math.PI / 360);
  const distance = Math.max(7 / tan, (halfWidth + 1) / tan / camera.aspect) * CONFIG.camera.fit;
  camera.position.set(...CONFIG.camera.direction).normalize().multiplyScalar(distance).add(controls.target);
  controls.maxDistance = distance * 2;
}
addEventListener('resize', resize);
resize();
fit();
update();
showInfo(null);

const p = new THREE.Vector3();
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
  for (const { el, point, shift } of labels) {
    p.copy(point).project(camera);
    el.style.transform = `translate(${shift}%, -50%) translate(${(p.x + 1) / 2 * innerWidth}px, ${(1 - p.y) / 2 * innerHeight}px)`;
  }
});
