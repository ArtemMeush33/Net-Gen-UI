// Cathedral: a transparent building around a vertical axis.
// Rose window = what the project consists of. Windows below it = data inputs. Filters inside = processes.
// Columns = skeleton. Flying buttresses = third-party services. Foundation = base and settings.
// Self-contained: never import from Platonic Solids or from prototypes.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { CONFIG } from './config.js';
import { layoutRose, circle } from './rose.js';
import { layoutSupports } from './supports.js';
import { buildNave, rowsFor } from './nave.js';
import { layoutInputs, filterOutline, figure, LightFlow } from './pipeline.js';

const data = await fetch(CONFIG.dataUrl).then(r => r.json());
const pipeline = data.pipelines[0]; // one process for now
const rows = rowsFor(pipeline.steps.length);
const front = rows[0], back = rows.at(-1);
const services = data.components.filter(c => c.type === 'Third-party');
const cells = layoutRose(data);
const supports = layoutSupports(services, cells, rows);
const inputs = layoutInputs(pipeline.inputs.map(id => data.inputs.find(i => i.id === id)), front);
const owner = data.components.find(c => c.id === pipeline.component); // the component that runs the process
const steps = pipeline.steps.map((s, i) => ({ id: s.id, kind: 'step', data: s, z: rows[i + 1], number: i + 1 }));
const output = { id: pipeline.output.id, kind: 'output', data: pipeline.output, z: back };
const flowIds = [...inputs, ...steps, output].map(i => i.id);
const items = Object.fromEntries([...cells, ...supports, ...inputs, ...steps, output].map(i => [i.id, i]));

const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.append(renderer.domElement);
const canvas = renderer.domElement;
const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.background);
const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, 0.1, 500);

// ---------------------------------------------------------------- helpers
const lineMaterials = [];
function drawLines(points, { color = CONFIG.ink, width = CONFIG.line.thin, opacity = CONFIG.opacity.main, parent = scene } = {}) {
  const material = new LineMaterial({ color, linewidth: width, transparent: true, opacity, depthWrite: false });
  lineMaterials.push(material);
  const object = new LineSegments2(new LineSegmentsGeometry().setPositions(points.flatMap(p => [p.x, p.y, p.z ?? 0])), material);
  parent.add(object);
  return object;
}
const loop = pts => pts.flatMap((p, i) => [p, pts[(i + 1) % pts.length]]);
const at = (pts, z) => pts.map(p => new THREE.Vector3(p.x, p.y, z));
const targets = []; // everything that can be hovered
function pane(id, outline, z, color, opacity, parent = scene) {
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(outline)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
  mesh.position.z = z;
  mesh.userData.id = id;
  parent.add(mesh);
  targets.push(mesh);
  return mesh;
}

// ---------------------------------------------------------------- skeleton and foundation
drawLines(buildNave(rows), { opacity: CONFIG.opacity.skeleton });
const plain = CONFIG.nave.half + CONFIG.foundation.margin; // the foundation is wider only where the supports stand
const wide = plain + CONFIG.supports.distance;
const halfZ = front + CONFIG.foundation.margin;
{
  const slab = new THREE.EdgesGeometry(new THREE.BoxGeometry(plain + wide, CONFIG.foundation.height, halfZ * 2)).translate(CONFIG.supports.side * (wide - plain) / 2, -CONFIG.foundation.height / 2, 0).attributes.position;
  drawLines(Array.from({ length: slab.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(slab, i)), { width: CONFIG.line.main, opacity: CONFIG.opacity.supports });
}

// ---------------------------------------------------------------- rose window, in the front of the building
const rose = new THREE.Group();
rose.position.set(0, CONFIG.rose.centerY, front);
scene.add(rose);
for (const cell of cells) {
  cell.glass = pane(cell.id, cell.outline, 0, CONFIG.ink, CONFIG.glass.normal, rose);
  cell.lines = drawLines(loop(cell.outline), { width: CONFIG.line.main, parent: rose });
}
drawLines(loop(circle(CONFIG.rose.rim)), { width: CONFIG.line.main, parent: rose });

// ---------------------------------------------------------------- inputs, filters, output
for (const i of inputs) {
  i.glass = pane(i.id, i.outline, front, CONFIG.ink, 0.1);
  i.lines = drawLines(loop(at(i.outline, front)), { width: CONFIG.line.main });
}
steps.forEach(s => {
  const outline = filterOutline();
  s.glass = pane(s.id, outline, s.z, CONFIG.ink, CONFIG.filter.opacity);
  s.lines = drawLines(loop(at(outline, s.z)), { width: CONFIG.line.main });
  if (s.data.by === 'person') drawLines(figure(CONFIG.filter.half - 0.55, s.z + 0.5), { opacity: 0.85 });
});
output.glass = pane(output.id, filterOutline(), back, CONFIG.ink, 0);
output.lines = drawLines(loop(at(filterOutline(), back)), { width: CONFIG.line.thin, opacity: 0.5 });
const stepIndex = id => steps.findIndex(s => s.id === id);
const flow = new LightFlow({ inputs, planes: steps.map(s => s.z), loopFrom: stepIndex(pipeline.loop.from), loopTo: stepIndex(pipeline.loop.to), end: back - 1 });
scene.add(flow.object);

// ---------------------------------------------------------------- supports
const hidden = new THREE.MeshBasicMaterial({ visible: false });
for (const s of supports) {
  const S = CONFIG.supports;
  s.lines = drawLines(s.segments, { opacity: CONFIG.opacity.supports });
  const pier = new THREE.Mesh(new THREE.BoxGeometry(0.9, S.height + S.pinnacle, 0.9), hidden);
  pier.position.set(s.foot.x, (S.height + S.pinnacle) / 2, s.foot.z);
  const from = new THREE.Vector3(s.foot.x, S.height - 0.4, s.foot.z);
  const flyer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, from.distanceTo(s.at)), hidden);
  flyer.position.copy(from).lerp(s.at, 0.5);
  flyer.lookAt(s.at);
  for (const m of [pier, flyer]) { m.userData.id = s.id; scene.add(m); targets.push(m); }
}

// ---------------------------------------------------------------- relations: what lights up together
// The rose shows parts only, so calls between components count as relations between their parts
const partOf = Object.fromEntries(data.components.filter(c => c.type !== 'Third-party').map(c => [c.id, c.part]));
const calls = [...new Map(data.components.flatMap(c => c.calls.map(to => [partOf[c.id] ?? c.id, partOf[to] ?? to]))
  .filter(([a, b]) => a !== b).map(pair => [[...pair].sort().join('|'), pair])).values()];
function related(id) {
  const item = items[id];
  if (item.kind === 'core') return null; // the centre shows the whole project
  if (flowIds.includes(id)) return { ids: new Set([...flowIds, owner.part]), pairs: [], flow: true };
  const pairs = calls.filter(pair => pair.includes(id));
  const isFlow = id === owner.part;
  const base = item.kind === 'service' ? [id, item.part] : [id];
  return { ids: new Set([...base, ...pairs.flat(), ...(isFlow ? flowIds : [])]), pairs, flow: isFlow };
}

const links = new THREE.Group();
rose.add(links);
function showLinks(pairs) {
  for (const l of links.children) { l.geometry.dispose(); l.material.dispose(); lineMaterials.splice(lineMaterials.indexOf(l.material), 1); }
  links.clear();
  for (const [a, b] of pairs) {
    if (items[a].kind === 'service' || items[b].kind === 'service') continue; // the buttress itself shows this relation
    const p = new THREE.Vector3(...items[a].center, 0.03), q = new THREE.Vector3(...items[b].center, 0.03);
    const mid = p.clone().lerp(q, 0.5).setZ(0.8 + p.distanceTo(q) * 0.35);
    const pts = new THREE.QuadraticBezierCurve3(p, mid, q).getPoints(28);
    drawLines(pts.slice(1).flatMap((x, i) => [pts[i], x]), { width: CONFIG.line.link, opacity: 1, parent: links });
  }
  resizeLines();
}

let hovered = null, selected = null, shown;
function update() {
  const id = hovered ?? selected;
  if (id === shown) return;
  shown = id;
  const rel = id ? related(id) : null, O = CONFIG.opacity;
  const on = x => !rel || rel.ids.has(x);
  for (const c of cells) {
    const lit = c.kind === 'core' || on(c.id);
    c.glass.material.opacity = !rel || c.kind === 'core' ? CONFIG.glass.normal : c.id === id ? CONFIG.glass.active : lit ? CONFIG.glass.active / 2 : CONFIG.glass.dimmed;
    c.lines.material.opacity = lit ? O.main : O.dimmed;
  }
  for (const s of supports) s.lines.material.opacity = !rel ? O.supports : on(s.id) ? 1 : O.dimmed;
  for (const x of [...inputs, ...steps]) {
    x.lines.material.opacity = on(x.id) ? O.main : O.dimmed;
    const base = x.kind === 'input' ? 0.1 : CONFIG.filter.opacity;
    x.glass.material.opacity = x.id === id ? CONFIG.filter.active : on(x.id) ? base : base * 0.3;
  }
  output.lines.material.opacity = id === output.id ? 1 : on(output.id) ? 0.5 : O.dimmed;
  flow.material.opacity = !rel || rel.flow ? 1 : 0.2;
  for (const l of labels) {
    l.el.classList.toggle('dim', !on(l.id));
    l.el.classList.toggle('on', !!rel && on(l.id));
  }
  showLinks(rel ? rel.pairs : []);
  showInfo(id);
}

// ---------------------------------------------------------------- labels and info panel
const labels = [];
// side: -1 = text ends at the point, 0 = centred, 1 = text starts there. view: 'front' or 'side' = hide when seen from the other one
function label(id, text, point, { side = 0, view } = {}) {
  const el = document.createElement('div');
  el.className = 'label';
  el.textContent = text;
  document.body.append(el);
  labels.push({ id, el, point, view, shift: (side - 1) * 50 });
}
for (const c of cells) if (c.kind === 'part') {
  const r = CONFIG.rose.rim + 0.35, side = Math.sign(Math.round(Math.cos(c.angle) * 10));
  label(c.id, c.data.name, new THREE.Vector3(Math.cos(c.angle) * r, CONFIG.rose.centerY + Math.sin(c.angle) * r, front), { side, view: 'front' });
}
for (const s of supports) label(s.id, s.data.name, new THREE.Vector3(s.foot.x, CONFIG.supports.height + CONFIG.supports.pinnacle + 0.35, s.foot.z));
for (const i of inputs) label(i.id, i.data.name, new THREE.Vector3(i.x, 0.3, front + 0.1), { view: 'front' });
for (const s of steps) label(s.id, `${s.number} ${s.data.name}`, new THREE.Vector3(0, CONFIG.filter.top + 0.3, s.z), { view: 'side' });
label(output.id, output.data.name, new THREE.Vector3(0, CONFIG.light.y, back - 1.4));

const info = document.getElementById('info');
function showInfo(id) {
  const item = items[id ?? 'core'], d = item.data;
  const partName = p => data.parts.find(x => x.id === p).name;
  const kind = {
    core: () => d.kind,
    part: () => 'Part of the product',
    service: () => `Third-party service, supports ${partName(item.part)}`,
    input: () => 'Data input',
    step: () => `Step ${item.number} of ${steps.length}, ${pipeline.name}` + (d.person ? `. ${data.people.find(p => p.id === d.person).name}` : ''),
    output: () => `Result of ${pipeline.name}`,
  }[item.kind]();
  const row = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el; };
  info.replaceChildren(row('h2', d.name), row('p', kind), row('p', d.description));
  if (item.kind === 'part') info.append(row('p', data.components.filter(c => c.part === id).map(c => c.name).join(', ')));
  if (d.health && d.health !== 'Healthy') info.append(row('strong', d.health));
}

// ---------------------------------------------------------------- pointer
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
function pick(e) {
  mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  ray.setFromCamera(mouse, camera);
  return ray.intersectObjects(targets)[0]?.object.userData.id ?? null;
}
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

// ---------------------------------------------------------------- view: turn around the vertical axis
// Dragging moves an invisible "rig" on a sphere around the axis. The real camera follows on an ellipse that is
// taller than wide, and its view point slides up and down the axis with it (same principle as in Platonic Solids).
const C = CONFIG.camera;
const rig = new THREE.PerspectiveCamera();
const controls = new OrbitControls(rig, canvas);
controls.target.set(0, C.targetY, 0);
controls.enablePan = false; // the axis always stays in the centre
controls.enableDamping = true;
controls.minPolarAngle = 0.08;
controls.maxPolarAngle = Math.PI - 0.08;
controls.minDistance = C.min;
const offset = new THREE.Vector3(), sphere = new THREE.Spherical(), aim = new THREE.Vector3();
const height = CONFIG.nave.spring + CONFIG.nave.half * Math.sqrt(3);
function placeCamera() {
  sphere.setFromVector3(offset.copy(rig.position).sub(controls.target));
  const h = Math.sin(sphere.phi) * sphere.radius, v = Math.cos(sphere.phi) * sphere.radius * C.tall;
  camera.position.set(Math.sin(sphere.theta) * h, C.targetY + v, Math.cos(sphere.theta) * h);
  aim.copy(controls.target);
  aim.y += Math.cos(sphere.phi) * C.aimShift * height;
  camera.lookAt(aim);
}
function resizeLines() { for (const m of lineMaterials) m.resolution.set(innerWidth, innerHeight); }
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  resizeLines();
  for (const l of labels) { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; }
}
function fit() { // start far enough away to see the whole building on any screen
  const tan = Math.tan(C.fov * Math.PI / 360), distance = Math.max((height + 3) / 2 / tan, 11.5 / tan / camera.aspect) + 14;
  rig.position.set(...C.direction).normalize().multiplyScalar(distance).add(controls.target);
  controls.maxDistance = distance * 2;
}
addEventListener('resize', resize);
resize();
fit();
update();
showInfo(null);

const ORDER = { step: 1, output: 1, part: 2, input: 3, service: 4 };
const rank = l => ORDER[items[l.id].kind] + (l.el.classList.contains('on') ? 0 : 10);

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = new THREE.Clock(), p = new THREE.Vector3();
let time = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!still || time === 0) flow.update(time += dt);
  controls.update();
  placeCamera();
  renderer.render(scene, camera);
  const facing = Math.abs(Math.cos(sphere.theta) * Math.sin(sphere.phi)); // 1 = straight at the front, 0 = from the side
  // Labels never cover each other: what is lit up comes first, then steps and parts, then the rest
  const taken = [];
  for (const l of [...labels].sort((a, b) => rank(a) - rank(b))) {
    p.copy(l.point).project(camera);
    const x = (p.x + 1) / 2 * innerWidth + l.shift / 100 * l.w, y = (1 - p.y) / 2 * innerHeight - l.h / 2;
    const hide = p.z > 1 || (l.view === 'front' && facing < 0.45) || (l.view === 'side' && facing > 0.93)
      || taken.some(t => x < t.x + t.w && t.x < x + l.w && y < t.y + t.h && t.y < y + l.h);
    if (!hide) taken.push({ x, y, w: l.w, h: l.h });
    l.el.style.visibility = hide ? 'hidden' : '';
    l.el.style.transform = `translate(${x}px, ${y}px)`;
  }
});
window.__cathedral = { rig, controls, camera, items };
