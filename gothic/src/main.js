// Cathedral: a transparent building around a vertical axis.
// Entrance (W): door = Overview, a guided walk. Rose window = what the project consists of. Windows below it = data inputs.
// Nave: filters = processes; business and customers stand on the gallery above them.
// Round end (E): core and chapels = the project and its parts; the dev team stands on the gallery above.
// Flying buttresses = third-party services. Foundation = base and settings.
// Self-contained: never import from Platonic Solids or from prototypes.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { CONFIG } from './config.js';
import { layoutRose, circle } from './rose.js';
import { layoutSupports } from './supports.js';
import { buildNave } from './nave.js';
import { makePlan, chapel, aroundEnd, V } from './plan.js';
import { layoutPeople, PLACES } from './people.js';
import { makeStops } from './walk.js';
import { layoutInputs, filterOutline, pointed, figure, LightFlow } from './pipeline.js';

const data = await fetch(CONFIG.dataUrl).then(r => r.json());
const pipeline = data.pipelines[0]; // one process for now
const plan = makePlan(pipeline.steps.length, data.parts.length);
const { rows, front } = plan, back = plan.naveEnd;
const services = data.components.filter(c => c.type === 'Third-party');
const cells = layoutRose(data);
const supports = layoutSupports(services, data.parts, plan);
const inputs = layoutInputs(pipeline.inputs.map(id => data.inputs.find(i => i.id === id)), front);
const owner = data.components.find(c => c.id === pipeline.component); // the component that runs the process
const steps = pipeline.steps.map((s, i) => ({ id: s.id, kind: 'step', data: s, z: rows[i + 1], number: i + 1 }));
const output = { id: pipeline.output.id, kind: 'output', data: pipeline.output, z: back };
const flowIds = [...inputs, ...steps, output].map(i => i.id);
const people = layoutPeople(data, plan);
const groups = PLACES.map(p => ({ id: p.id, kind: 'group', data: p, members: p.members, at: p.at }));
const door = { id: 'door', kind: 'door', data: { name: 'Overview', description: 'Start here: a short walk through the project.' } };
const items = Object.fromEntries([...cells, ...supports, ...inputs, ...steps, ...people, ...groups, output, door].map(i => [i.id, i]));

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
function drawLines(points, { color = CONFIG.ink, width = CONFIG.line.thin, opacity = CONFIG.opacity.main, parent = scene, tint } = {}) {
  const material = new LineMaterial({ color, linewidth: width, transparent: true, opacity, depthWrite: false, vertexColors: !!tint });
  lineMaterials.push(material);
  const geometry = new LineSegmentsGeometry().setPositions(points.flatMap(p => [p.x, p.y, p.z ?? 0]));
  if (tint) geometry.setColors(points.flatMap(p => tint(p).toArray())); // a colour for every point of the line
  const object = new LineSegments2(geometry, material);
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
{
  const { skeleton, rising } = buildNave(plan), N = CONFIG.nave;
  const ink = new THREE.Color(CONFIG.ink), dark = new THREE.Color(CONFIG.background);
  drawLines(skeleton, { opacity: CONFIG.opacity.skeleton });
  drawLines(rising, { opacity: CONFIG.opacity.skeleton, tint: p => dark.clone().lerp(ink, Math.max(0, 1 - (p.y - N.open) / (N.top - N.open)) ** N.fade) });
}
{ // the foundation follows the plan: narrow under the nave, wide and round under the project
  const plain = CONFIG.nave.half + CONFIG.gallery.width + CONFIG.foundation.margin, edge = front + CONFIG.foundation.margin;
  const wide = aroundEnd(plan, plan.reach, 0, plan.naveEnd + CONFIG.foundation.margin);
  const outline = [V(plain, 0, edge), V(plain, 0, wide[0].z), ...wide, V(-plain, 0, wide[0].z), V(-plain, 0, edge)];
  const low = outline.map(p => p.clone().setY(-CONFIG.foundation.height));
  drawLines([...loop(outline), ...loop(low), ...[0, 1, 2, outline.length - 3, outline.length - 2, outline.length - 1].flatMap(i => [outline[i], low[i]])], { width: CONFIG.line.main, opacity: CONFIG.opacity.supports });
}

// ---------------------------------------------------------------- the project: core and one chapel per part
const partCells = cells.filter(c => c.kind === 'part');
const core = V(0, 0, plan.apse);
{
  const R = CONFIG.end.core, ring = (r, y) => loop(circle(r, 64).map(p => V(p.x, y, plan.apse + p.y)));
  items.core.place = drawLines([...ring(R, 0.02), ...ring(R, 1), ...ring(R * 0.45, 1), ...circle(R, 8).flatMap(p => [V(p.x, 0.02, plan.apse + p.y), V(p.x, 1, plan.apse + p.y)])], { width: CONFIG.line.main });
}
partCells.forEach((c, i) => {
  const { lines, glass, middle, top } = chapel(plan.places[i]);
  c.anchor = middle; c.top = top;
  c.place = drawLines(lines, { width: CONFIG.line.main });
  c.room = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(glass), new THREE.MeshBasicMaterial({ color: CONFIG.ink, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  c.room.userData.id = c.id;
  scene.add(c.room); targets.push(c.room);
  const start = core.clone().addScaledVector(middle.clone().sub(core).setY(0).normalize(), CONFIG.end.core);
  c.path = drawLines([start.setY(0.02), plan.places[i].foot(CONFIG.end.ambulatory).setY(0.02)]); // the core reaches every part
});

// ---------------------------------------------------------------- rose window, in the front of the building
const rose = new THREE.Group();
rose.position.set(0, CONFIG.rose.centerY, front);
scene.add(rose);
for (const cell of cells) {
  cell.glass = pane(cell.id, cell.outline, 0, CONFIG.ink, CONFIG.glass.normal, rose);
  cell.lines = drawLines(loop(cell.outline), { width: CONFIG.line.main, parent: rose });
}
drawLines(loop(circle(CONFIG.rose.rim)), { width: CONFIG.line.main, parent: rose });

// ---------------------------------------------------------------- entrance: the door starts the Overview
{
  const D = CONFIG.door, outline = pointed(0, D.width / 2, 0, D.top - D.width * 0.6, D.top);
  door.glass = pane('door', outline, front, CONFIG.ink, 0.1);
  door.lines = drawLines([...loop(at(outline, front)), V(0, 0, front), V(0, D.top, front)], { width: CONFIG.line.main });
}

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
const flow = new LightFlow({ inputs, planes: steps.map(s => s.z), loopFrom: stepIndex(pipeline.loop.from), loopTo: stepIndex(pipeline.loop.to), end: plan.apse + CONFIG.end.core });
scene.add(flow.object);

// ---------------------------------------------------------------- supports
const hidden = new THREE.MeshBasicMaterial({ visible: false });
for (const s of supports) {
  const S = CONFIG.supports;
  s.lines = drawLines(s.segments, { opacity: CONFIG.opacity.supports });
  const pier = new THREE.Mesh(new THREE.BoxGeometry(0.9, S.height + S.pinnacle, 0.9), hidden);
  pier.rotation.y = Math.atan2(s.dir.x, s.dir.z);
  pier.position.set(s.foot.x, (S.height + S.pinnacle) / 2, s.foot.z);
  const from = new THREE.Vector3(s.foot.x, S.height - 0.4, s.foot.z);
  const flyer = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, from.distanceTo(s.at)), hidden);
  flyer.position.copy(from).lerp(s.at, 0.5);
  flyer.lookAt(s.at);
  for (const m of [pier, flyer]) { m.userData.id = s.id; scene.add(m); targets.push(m); }
}

// ---------------------------------------------------------------- people on the gallery
for (const p of people) {
  p.lines = drawLines(figure(p.at.x, p.at.z, p.at.y), { opacity: 0.85 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.1, 0.8), hidden);
  body.position.copy(p.at).y += 1.05;
  body.userData.id = p.id;
  scene.add(body); targets.push(body);
}

// ---------------------------------------------------------------- relations: what lights up together
// The rose shows parts only, so calls between components count as relations between their parts
const partOf = Object.fromEntries(data.components.filter(c => c.type !== 'Third-party').map(c => [c.id, c.part]));
const calls = [...new Map(data.components.flatMap(c => c.calls.map(to => [partOf[c.id] ?? c.id, partOf[to] ?? to]))
  .filter(([a, b]) => a !== b).map(pair => [[...pair].sort().join('|'), pair])).values()];
const team = groups.find(g => g.id === 'group-team').members;
function related(id) {
  const item = items[id];
  if (item.kind === 'core' || item.kind === 'door') return null; // the core shows the whole project
  if (flowIds.includes(id)) return { ids: new Set([...flowIds, owner.part, ...pipeline.steps.map(s => s.person).filter(Boolean)]), pairs: [], flow: true };
  if (item.kind === 'group') return { ids: new Set([id, ...item.members]), pairs: [], flow: false };
  if (item.kind === 'person') return { ids: new Set([id, item.group, ...item.parts]), pairs: item.parts.map(p => [id, p]), flow: false };
  if (item.kind === 'service') return { ids: new Set([id, item.part]), pairs: [], flow: false }; // the buttress itself shows the relation
  const pairs = calls.filter(pair => pair.includes(id));
  const own = team.filter(p => items[p].parts.includes(id));
  const isFlow = id === owner.part;
  return { ids: new Set([id, ...pairs.flat(), ...own, ...services.filter(s => s.supports === id).map(s => s.id), ...(isFlow ? flowIds : [])]), pairs: [...pairs, ...own.map(p => [p, id])], flow: isFlow };
}

const links = new THREE.Group();
scene.add(links);
function showLinks(pairs) {
  for (const l of links.children) { l.geometry.dispose(); l.material.dispose(); lineMaterials.splice(lineMaterials.indexOf(l.material), 1); }
  links.clear();
  for (const [a, b] of pairs) {
    if (items[a].kind === 'service' || items[b].kind === 'service') continue;
    const from = items[a].anchor ?? items[a].at.clone().setY(items[a].at.y + 0.9), to = items[b].anchor;
    const mid = from.clone().lerp(to, 0.5);
    if (items[a].kind === 'part') mid.lerp(core, 0.45).setY(2.2); // parts meet through the middle
    else mid.y += 0.8;
    const pts = new THREE.QuadraticBezierCurve3(from, mid, to).getPoints(28);
    drawLines(pts.slice(1).flatMap((x, i) => [pts[i], x]), { width: CONFIG.line.link, opacity: 1, parent: links });
  }
  resizeLines();
}

let hovered = null, selected = null, shown, stop = null; // stop = the current place of the guided walk
function update() {
  const id = hovered ?? selected, key = stop ?? id;
  if (key === shown) return;
  shown = key;
  const rel = stop ? { ids: new Set(stop.ids), pairs: [], flow: stop.ids.includes(output.id) } : id ? related(id) : null, O = CONFIG.opacity;
  const on = x => !rel || rel.ids.has(x);
  for (const c of cells) {
    const lit = c.kind === 'core' || on(c.id);
    c.glass.material.opacity = !rel || c.kind === 'core' ? CONFIG.glass.normal : c.id === id ? CONFIG.glass.active : lit ? CONFIG.glass.active / 2 : CONFIG.glass.dimmed;
    c.lines.material.opacity = lit ? O.main : O.dimmed;
    c.place.material.opacity = lit ? O.main : O.dimmed;
    if (c.kind === 'core') continue;
    c.room.material.opacity = !rel ? CONFIG.glass.normal : c.id === id ? 0.22 : lit ? 0.12 : 0.02;
    c.path.material.opacity = !rel ? 0.4 : lit ? 0.7 : 0.08;
  }
  for (const p of people) p.lines.material.opacity = on(p.id) ? O.main : O.dimmed;
  door.lines.material.opacity = id === 'door' || !rel ? O.main : O.dimmed;
  door.glass.material.opacity = id === 'door' ? CONFIG.filter.active : 0.1;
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
function label(id, text, point, { side = 0, view, quiet } = {}) {
  const el = document.createElement('div');
  el.className = 'label';
  el.textContent = text;
  document.body.append(el);
  labels.push({ id, el, point, view, quiet, shift: (side - 1) * 50 });
}
for (const c of cells) if (c.kind === 'part') {
  const r = CONFIG.rose.rim + 0.35, side = Math.sign(Math.round(Math.cos(c.angle) * 10));
  label(c.id, c.data.name, new THREE.Vector3(Math.cos(c.angle) * r, CONFIG.rose.centerY + Math.sin(c.angle) * r, front), { side, view: 'front' });
}
for (const c of partCells) label(c.id, c.data.name, c.top.clone().setY(c.top.y + 0.35), { view: 'end' });
for (const g of groups) label(g.id, g.data.name, g.at);
for (const p of people) label(p.id, p.data.name, p.at.clone().setY(p.at.y + 2.35), { quiet: true }); // names appear when the person is lit up
label('core', data.meta.name, core.clone().setY(1.5));
label('door', 'Overview', V(0, -0.35, front + 0.1), { view: 'front' });
for (const s of supports) label(s.id, s.data.name, new THREE.Vector3(s.foot.x, CONFIG.supports.height + CONFIG.supports.pinnacle + 0.35, s.foot.z));
for (const i of inputs) label(i.id, i.data.name, new THREE.Vector3(i.x, CONFIG.inputs.bottom + 0.1, front + 0.1), { view: 'front' });
for (const s of steps) label(s.id, `${s.number} ${s.data.name}`, new THREE.Vector3(0, CONFIG.filter.top + 0.3, s.z), { view: 'side' });
label(output.id, output.data.name, V(0, CONFIG.light.y + 0.9, back - CONFIG.nave.bay));

const info = document.getElementById('info');
function showInfo(id) {
  if (stop) return showStop();
  const item = items[id ?? 'core'], d = item.data;
  const partName = p => data.parts.find(x => x.id === p).name;
  const kind = {
    core: () => d.kind,
    part: () => 'Part of the product',
    service: () => `Third-party service, supports ${partName(item.part)}`,
    input: () => 'Data input',
    door: () => 'Entrance',
    group: () => `${item.members?.length} people`,
    person: () => d.group,
    step: () => `Step ${item.number} of ${steps.length}, ${pipeline.name}` + (d.person ? `. ${data.people.find(p => p.id === d.person).name}` : ''),
    output: () => `Result of ${pipeline.name}`,
  }[item.kind]();
  const row = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el; };
  info.replaceChildren(row('h2', d.name), row('p', kind), row('p', d.description ?? d.role));
  if (item.kind === 'person' && item.parts.length) info.append(row('p', `${d.worksOn.length ? 'Works on' : 'Uses'}: ${item.parts.map(partName).join(', ')}`));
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
canvas.addEventListener('pointerdown', e => { if (stop) return; down = [e.clientX, e.clientY]; hovered = null; });
canvas.addEventListener('pointermove', e => {
  if (stop || e.pointerType !== 'mouse' || e.buttons) return;
  hovered = pick(e);
  canvas.style.cursor = hovered ? 'pointer' : '';
  update();
});
canvas.addEventListener('pointerleave', () => { if (stop) return; hovered = null; update(); });
canvas.addEventListener('pointerup', e => {
  if (stop || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; // it was a drag
  const id = pick(e);
  down = null;
  if (id === 'door') return go(0);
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
const height = C.size; // height of the part that must fit on the screen; the columns go on above it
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
  const tan = Math.tan(C.fov * Math.PI / 360), distance = Math.max((height + 3) / 2 / tan, (front + 1) / tan / camera.aspect) + CONFIG.camera.back;
  rig.position.set(...C.direction).normalize().multiplyScalar(distance).add(controls.target);
  controls.maxDistance = distance * 2;
}

// ---------------------------------------------------------------- guided walk (Overview)
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stops = makeStops({ data, pipeline, plan, inputs, steps, people, places: PLACES, supports });
const start = document.getElementById('start'), walk = document.getElementById('walk');
const [previous, next, leave] = ['previous', 'next', 'leave'].map(k => document.getElementById(k));
const seen = { from: new THREE.Vector3(), to: new THREE.Vector3() }, goal = { from: new THREE.Vector3(), to: new THREE.Vector3() };
let move = 1; // 0 = the camera leaves a place, 1 = it has arrived
function go(i) {
  stop = stops[i] ?? null;
  hovered = selected = null;
  seen.from.copy(camera.position); seen.to.copy(aim);
  move = still ? 1 : 0;
  controls.enabled = !stop;
  walk.hidden = !stop; start.hidden = !!stop;
  if (stop) { previous.disabled = i === 0; next.textContent = i === stops.length - 1 ? 'Finish' : 'Next'; }
  update();
  (stop ? next : start).focus({ preventScroll: true });
}
function showStop() {
  const row = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el; };
  info.replaceChildren(row('h2', stop.title), row('p', `Overview, ${stops.indexOf(stop) + 1} of ${stops.length}`), row('p', stop.text));
}
start.onclick = () => go(0);
previous.onclick = () => go(stops.indexOf(stop) - 1);
next.onclick = () => go(stops.indexOf(stop) + 1);
leave.onclick = () => go(-1);
addEventListener('keydown', e => {
  if (!stop) return;
  if (e.key === 'Escape') go(-1);
  if (e.key === 'ArrowRight') next.click();
  if (e.key === 'ArrowLeft') previous.click();
});
const free = new THREE.Vector3();
function placeWalk(dt) { // blends between the free camera and the places of the walk
  if (!stop && move >= 1) return;
  free.copy(camera.position); // where the free camera is now
  goal.from.copy(stop ? stop.from : free); goal.to.copy(stop ? stop.to : aim);
  if (stop) { // narrow screens: step back so that everything still fits
    const back = Math.max(1, 1.25 / camera.aspect);
    goal.from.sub(goal.to).multiplyScalar(back).add(goal.to);
  }
  move = Math.min(1, move + dt / CONFIG.camera.walkSeconds);
  const t = move * move * (3 - 2 * move);
  camera.position.lerpVectors(seen.from, goal.from, t);
  aim.lerpVectors(seen.to, goal.to, t);
  camera.lookAt(aim);
}
addEventListener('resize', resize);
resize();
fit();
update();
showInfo(null);

const ORDER = { door: 0, group: 1, step: 2, output: 5, core: 2, part: 3, input: 3, service: 4, person: 5 };
const rank = l => ORDER[items[l.id].kind] + (l.el.classList.contains('on') ? 0 : 10);

const clock = new THREE.Clock(), p = new THREE.Vector3();
let time = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!still || time === 0) flow.update(time += dt);
  controls.update();
  placeCamera();
  placeWalk(dt);
  renderer.render(scene, camera);
  const ahead = Math.cos(sphere.theta) * Math.sin(sphere.phi), facing = Math.abs(ahead); // 1 = straight at the front, 0 = from the side, -1 = from the end
  // Labels never cover each other: what is lit up comes first, then steps and parts, then the rest
  const taken = [info, document.getElementById('versions')].filter(Boolean).map(el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }); // nothing under the texts
  for (const l of [...labels].sort((a, b) => rank(a) - rank(b))) {
    p.copy(l.point).project(camera);
    const x = (p.x + 1) / 2 * innerWidth + l.shift / 100 * l.w, y = (1 - p.y) / 2 * innerHeight - l.h / 2;
    const lit = l.el.classList.contains('on');
    const hide = p.z > 1 || (l.quiet && !lit) || (stop ? !lit || items[l.id].kind === 'group' || (l.view === 'front') !== (stop.to.z > plan.naveEnd) && items[l.id].kind === 'part'
      : (l.view === 'front' && ahead < 0.45) || (l.view === 'end' && ahead > 0.85) || (l.view === 'side' && facing > 0.93))
      || taken.some(t => x < t.x + t.w && t.x < x + l.w && y < t.y + t.h && t.y < y + l.h);
    if (!hide) taken.push({ x, y, w: l.w, h: l.h });
    l.el.style.visibility = hide ? 'hidden' : '';
    l.el.style.transform = `translate(${x}px, ${y}px)`;
  }
});
window.__cathedral = { rig, controls, camera, items, go, stops };
