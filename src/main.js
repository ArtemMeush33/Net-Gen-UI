// New Gen UI: 3D structure experiment.
// Reads the project data, grows each organism on its lattice, stacks them into
// horizontal layers and wires up links, threads, interaction and the activity replay.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STYLE } from './style.js';
import { v, contactType, sharedVerts, OCTA_EDGE_NEIGHBOURS, OCTA_POINT_NEIGHBOURS, TO_HEX_NEIGHBOURS, TO_SQUARE_NEIGHBOURS } from './lattice.js';
import { growTeam, growAgents, growTech, growThirdParty } from './growth.js';
import { growSkills } from './skills.js';
import { buildFigure, transformSolid, rethickenFigures, setLineResolution, faceCamera, buildGhostCircles } from './figures.js';
import { Link, Threads, Pulse } from './links.js';
import { buildTaskLayer, makeLabel } from './tasks.js';
import { buildSpace, layerMarks } from './space.js';
import { setupInteraction } from './interaction.js';
import { ICONS } from './icons.js';
import { applyOverrides, restyleTracked } from './style.js';
import { loadSettings } from './settings-store.js';
import { setupEditor } from './editor.js';
import { GREEN, currentTheme, switchTheme } from './theme.js';
import { setupGestures } from './gestures.js';

// saved settings (edit mode / view.html) replace the factory defaults before anything is built
const loadedSettings = await loadSettings();
applyOverrides(loadedSettings.values);
const THEME = currentTheme();
if (THEME === 'green') applyOverrides(GREEN); // green theme: light lines on the CSS gradient

const TECH_SCALE = 0.55;   // truncated octahedra are larger than octahedra; scale them to sit well beside people
const LAYER_MARGIN = 1.7;  // empty space between layers

const data = await fetch('data/dishly.json').then(r => r.json());
const people = data.people, comps = data.components;
const compById = Object.fromEntries(comps.map(c => [c.id, c]));

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
renderer.setClearColor(0x000000, 0);
const themeBtn = document.getElementById('theme-btn');
themeBtn.addEventListener('click', switchTheme);
themeBtn.title = themeBtn.ariaLabel = THEME === 'green' ? 'Switch to light theme' : 'Switch to green theme';
// page + glass panels follow the (possibly user-edited) background colour and panel opacity
function applySceneStyle() {
  const c = new THREE.Color(STYLE.background);
  scene.background = THEME === 'green' ? null : c; // green: transparent, the page gradient shows through
  const rgb = [c.r, c.g, c.b].map(x => Math.round(x * 255)).join(',');
  document.documentElement.style.setProperty('--bg', `rgb(${rgb})`);
  document.documentElement.style.setProperty('--panel', `rgba(${rgb},${STYLE.panel.opacity})`);
  document.querySelectorAll('#layers label[data-layer]').forEach(l => l.style.setProperty('--c', '#' + STYLE.layerColors[l.dataset.layer].toString(16).padStart(6, '0')));
}
applySceneStyle();
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 500);
// Camera path (2026-12-16): orbit drags move an invisible "rig" camera on a sphere around the target;
// the real camera follows on an ellipse 1.5x taller than wide (see placeCamera), and its view point
// slides up/down the centre line with it.
const rig = new THREE.PerspectiveCamera();
const controls = new OrbitControls(rig, renderer.domElement);
controls.minPolarAngle = 0.08;           // almost straight down ...
controls.maxPolarAngle = Math.PI - 0.08; // ... and almost straight up; never flips
const ELLIPSE_TALL = 1.5;  // vertical semi-axis = 1.5 x horizontal (Artem, 2026-12-16)
const AIM_SHIFT = 0.3;     // at the top/bottom limit the view point is 30% of the centre line above/below the middle
let centreLine = 1;        // height of the scene's centre line, set in fit()
const _off = new THREE.Vector3(), _sph = new THREE.Spherical(), _aim = new THREE.Vector3();
function placeCamera() {
  _off.copy(rig.position).sub(controls.target);
  _sph.setFromVector3(_off);
  const h = Math.sin(_sph.phi) * _sph.radius, v = Math.cos(_sph.phi) * _sph.radius * ELLIPSE_TALL;
  camera.position.set(controls.target.x + Math.sin(_sph.theta) * h, controls.target.y + v, controls.target.z + Math.cos(_sph.theta) * h);
  const k = THREE.MathUtils.clamp(Math.cos(_sph.phi) / Math.cos(controls.minPolarAngle), -1, 1); // 1 at the top limit, -1 at the bottom
  _aim.copy(controls.target);
  _aim.y += k * AIM_SHIFT * centreLine;
  camera.lookAt(_aim);
}
controls.enableDamping = true;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.35;
controls.addEventListener('start', () => { controls.autoRotate = false; });

// ---------------------------------------------------------------- grow organisms (pure geometry first)
const organisms = [];

// People: one organism per group (decided: same group = same organism, figures can touch)
const GROUPS = ['Stakeholders', 'Development team', 'Clients and users'];
const peopleOrgs = GROUPS.map(name => {
  const members = people.filter(p => p.group === name);
  const team = growTeam(members, people);
  const agents = data.agents.filter(a => members.some(m => m.id === a.supervisedBy));
  const figs = [...team.figures, ...growAgents(agents, team, people)];
  return { name, layer: 'people', figs, lattice: 'octa', slots: team.octaCentres };
});

// Technical organism + third-party organisms
const tech = growTech(comps);
const techOrg = { name: 'Dishly service body', layer: 'tech', figs: tech.figures.map(f => ({ ...f, solid: transformSolid(f.solid, TECH_SCALE, [0, 0, 0]) })), lattice: 'to' };
const thirdOrgs = comps.filter(c => c.type === 'Third-party').map(c => {
  const eps = comps.filter(e => e.partOf === c.id);
  const g = growThirdParty(c, eps);
  return { name: c.name, layer: 'thirdParty', figs: g.figures.map(f => ({ ...f, solid: transformSolid(f.solid, TECH_SCALE, [0, 0, 0]) })) };
});

// ---------------------------------------------------------------- arrange in layers
const bboxOf = figs => {
  const b = new THREE.Box3();
  figs.forEach(f => f.solid.verts.forEach(p => b.expandByPoint(new THREE.Vector3(...p))));
  return b;
};
const shiftOrg = (org, d) => { org.figs.forEach(f => { f.solid = transformSolid(f.solid, 1, d); }); org.offset = v.add(org.offset || [0, 0, 0], d); };

// tech: centre on the axis, bottom at y = 0
{
  const b = bboxOf(techOrg.figs), c = b.getCenter(new THREE.Vector3());
  shiftOrg(techOrg, [-c.x, -b.min.y, -c.z]);
}
const techBox = bboxOf(techOrg.figs);
const techR = Math.max(techBox.max.x, -techBox.min.x, techBox.max.z, -techBox.min.z);

// third-party organisms on a ring, each in the direction of the components that call it
{
  const centre = techBox.getCenter(new THREE.Vector3());
  const want = thirdOrgs.map(o => {
    const ids = new Set(o.figs.map(f => f.id));
    const callers = techOrg.figs.filter(f => (compById[f.id]?.calls || []).some(x => ids.has(x)));
    const d = new THREE.Vector3();
    callers.forEach(f => d.add(new THREE.Vector3(...f.solid.center).sub(centre)));
    return Math.atan2(d.z, d.x);
  });
  const order = thirdOrgs.map((o, i) => i).sort((a, b) => want[a] - want[b]);
  const minSep = (Math.PI * 2 / thirdOrgs.length) * 0.85;
  const ang = order.map(i => want[i]);
  for (let k = 0; k < 20; k++) for (let i = 1; i < ang.length; i++) if (ang[i] - ang[i - 1] < minSep) ang[i] = ang[i - 1] + minSep;
  order.forEach((idx, k) => {
    const r = techR + 2.6;
    shiftOrg(thirdOrgs[idx], [Math.cos(ang[k]) * r, centre.y, Math.sin(ang[k]) * r]);
  });
}

const allTechBox = bboxOf([...techOrg.figs, ...thirdOrgs.flatMap(o => o.figs)]);

// tasks layer sits above the technical layer
const taskLayer = buildTaskLayer(data.tasks);
const tasksY = allTechBox.max.y + LAYER_MARGIN;
taskLayer.group.position.set(0, tasksY, 0);
const stackHeight = taskLayer.height + 0.2;
const tasksTop = tasksY + stackHeight;

// people layer on top: organisms side by side along x
{
  const peopleY = tasksTop + LAYER_MARGIN + 1;
  const boxes = peopleOrgs.map(o => bboxOf(o.figs));
  const widths = boxes.map(b => b.max.x - b.min.x);
  const total = widths.reduce((s, w) => s + w, 0) + (peopleOrgs.length - 1) * 2.4;
  let x = -total / 2;
  peopleOrgs.forEach((o, i) => {
    const b = boxes[i], c = b.getCenter(new THREE.Vector3());
    shiftOrg(o, [x - b.min.x, peopleY - b.min.y, -c.z]);
    x += widths[i] + 2.4;
  });
}

// skills layer on top (2026-12-16): one sphere per skill, above the agents that use it
const peopleTop = bboxOf(peopleOrgs.flatMap(o => o.figs)).max.y;
const skillsY = peopleTop + LAYER_MARGIN + STYLE.skill.radius;
const agentPos = Object.fromEntries(peopleOrgs.flatMap(o => o.figs).filter(f => f.type === 'agent').map(f => [f.id, f.solid.center]));
const skillGrowth = growSkills(data.agents, data.skillGroups, agentPos, skillsY);
const skillsOrg = { name: 'Skills', layer: 'skills', figs: skillGrowth.figs, noSpread: true };

organisms.push(...peopleOrgs, techOrg, ...thirdOrgs, skillsOrg);

// ---------------------------------------------------------------- build Three.js objects
const layers = {};
for (const name of ['skills', 'people', 'tasks', 'tech', 'thirdParty', 'links', 'space', 'threads']) {
  layers[name] = new THREE.Group();
  scene.add(layers[name]);
}
layers.tasks.add(taskLayer.group);

const figById = {};
for (const org of organisms) {
  org.figures = [];
  for (const f of org.figs) {
    buildFigure(f);
    f.organism = org;
    f.data = f.type === 'person' ? people.find(p => p.id === f.id)
      : f.type === 'agent' ? data.agents.find(a => a.id === f.id)
      : f.type === 'skill' ? { name: f.name, agents: f.agents }
      : compById[f.id];
    layers[org.layer].add(f.object);
    org.figures.push(f);
    figById[f.id] = f;
  }
  // hairline threads between every pair of touching figures in the organism
  const pairs = [];
  for (let i = 0; i < org.figs.length; i++) for (let j = i + 1; j < org.figs.length; j++) {
    const a = org.figs[i], b = org.figs[j];
    for (const p of sharedVerts(a.solid.verts, b.solid.verts)) {
      pairs.push({
        a, b,
        la: new THREE.Vector3(...v.mul(v.sub(p, a.solid.center), STYLE.shrink)),
        lb: new THREE.Vector3(...v.mul(v.sub(p, b.solid.center), STYLE.shrink)),
      });
    }
  }
  org.threads = new Threads(pairs);
  layers.threads.add(org.threads.object);
}
for (const c of taskLayer.cards) figById[c.id] = c;

// skills layer: potential spheres (equator circles on free cells) and a name over each group
layers.skills.add(buildGhostCircles(skillGrowth.ghosts, STYLE.skill.radius));
for (const g of skillGrowth.groups) {
  const l = makeLabel(g.name, 0.26);
  l.position.set(g.center[0], g.center[1] + STYLE.skill.radius + 0.45, g.center[2]);
  layers.skills.add(l);
}

// organism names
for (const org of organisms.filter(o => o.layer === 'people')) {
  const b = bboxOf(org.figs);
  const l = makeLabel(org.name, 0.32);
  l.position.set((b.min.x + b.max.x) / 2, b.max.y + 0.5, (b.min.z + b.max.z) / 2);
  layers.people.add(l);
}

// ---------------------------------------------------------------- links
const links = [];
const pos = f => () => f.object.getWorldPosition(new THREE.Vector3());
const layerOf = f => f.isCard ? 'tasks' : f.organism.layer;
function link(a, b, opts = {}) {
  const fa = figById[a], fb = figById[b];
  if (!fa || !fb) return;
  const l = new Link({ from: pos(fa), to: pos(fb), ...opts, meta: { a, b, layers: [layerOf(fa), layerOf(fb)], ...(opts.meta || {}) } });
  links.push(l);
  layers.links.add(l.group);
}

for (const p of people) {
  p.worksOn.forEach(c => link(p.id, c, { meta: { rel: 'works on' } }));
  p.uses.forEach(c => link(p.id, c, { kind: 'dashed', meta: { rel: 'uses' } }));
  // reports to across organisms (inside an organism the contact itself shows it)
  const lead = figById[p.reportsTo];
  if (lead && figById[p.id] && lead.organism !== figById[p.id].organism) link(p.id, p.reportsTo, { kind: 'dashed', arrow: true, meta: { rel: 'reports to' } });
}
for (const a of data.agents) a.worksOn.forEach(c => link(a.id, c, { kind: 'dashed', meta: { rel: 'agent works on' } }));
for (const s of skillsOrg.figs) s.agents.forEach(a => link(a, s.id, { meta: { rel: 'has skill' } }));
for (const t of data.tasks) {
  t.assignees.forEach(p => link(t.id, p, { meta: { rel: 'assigned to' } }));
  if (t.agent) link(t.id, t.agent, { kind: 'dashed', meta: { rel: 'agent on task' } });
  t.blockedBy.forEach(b => link(b, t.id, { kind: 'dashed', arrow: true, colorKey: t.status === 'Blocked' ? 'link.blocked' : 'link.color', meta: { rel: 'blocks' } }));
}
// calls from the service body to third-party organisms; two-way = double line (decided)
for (const c of comps.filter(c => !['Third-party', 'Endpoint'].includes(c.type))) {
  const targets = (c.calls || []).filter(x => ['Third-party', 'Endpoint'].includes(compById[x]?.type));
  const viaEndpoint = new Set(targets.filter(x => compById[x].type === 'Endpoint').map(x => compById[x].partOf));
  for (const x of targets) {
    if (compById[x].type === 'Third-party' && viaEndpoint.has(x)) continue; // the endpoint line is more precise
    link(c.id, x, { arrow: true, meta: { rel: 'calls' } });
  }
}
for (const e of comps.filter(c => c.type === 'Endpoint')) {
  for (const back of e.calls) {
    const l = links.find(l => l.meta.a === back && l.meta.b === e.id);
    if (l) { layers.links.remove(l.group); links.splice(links.indexOf(l), 1); }
    link(back, e.id, { double: true, arrow: true, meta: { rel: 'two-way' } });
  }
}

const latticeDots = []; // dot clouds around the 3D shapes (free slots + occupied vertices)
// ---------------------------------------------------------------- space
{
  const b = new THREE.Box3();
  organisms.forEach(o => b.union(bboxOf(o.figs)));
  b.union(new THREE.Box3().setFromObject(taskLayer.group));
  b.expandByScalar(0.9);

  // hexagonal volume: circumradius so every figure fits inside the hexagon's flat sides
  const center = b.getCenter(new THREE.Vector3());
  let reach = 0;
  organisms.forEach(o => o.figs.forEach(f => f.solid.verts.forEach(p => { reach = Math.max(reach, Math.hypot(p[0] - center.x, p[2] - center.z)); })));
  const radius = (reach + 0.9) / Math.cos(Math.PI / 6);
  taskLayer.layout(radius / 2); // task ring: grows with task count, max = half the hexagon's radius
  const C = STYLE.layerColors;
  const rings = [
    { key: 'tech', label: 'Service body', layers: ['tech', 'thirdParty'], color: C.tech, y: b.min.y },
    { key: 'tasks', label: 'Tasks', layers: ['tasks'], color: C.tasks, y: allTechBox.max.y + LAYER_MARGIN / 2 },
    { key: 'people', label: 'People and agents', layers: ['people'], color: C.people, y: tasksTop + LAYER_MARGIN / 2 + 0.5 },
    { key: 'skills', label: 'Skills', layers: ['skills'], color: C.skills, y: peopleTop + LAYER_MARGIN / 2 },
  ];

  // lattice dots + projections, grouped per layer so a layer filter hides them too
  const marks = {};
  const bucket = k => (marks[k] ||= { freeSlots: [], occupied: [], drops: [] });
  for (const org of organisms) {
    const m = bucket(org.layer);
    const taken = new Set(org.figs.map(f => v.key(f.solid.center)));
    org.figs.forEach(f => f.solid.verts.forEach(p => m.occupied.push(new THREE.Vector3(...p))));
    if (org.layer === 'people') {
      for (const f of org.figs.filter(f => f.type === 'person')) for (const o of [...OCTA_EDGE_NEIGHBOURS, ...OCTA_POINT_NEIGHBOURS]) {
        const p = v.add(f.solid.center, o);
        if (!taken.has(v.key(p))) m.freeSlots.push(new THREE.Vector3(...p));
      }
    } else if (org === techOrg) {
      for (const f of org.figs.filter(f => f.solid.kind === 'truncatedOctahedron')) for (const o of [...TO_HEX_NEIGHBOURS, ...TO_SQUARE_NEIGHBOURS]) {
        const p = v.add(f.solid.center, v.mul(o, TECH_SCALE));
        if (!taken.has(v.key(p)) && !techOrg.figs.some(g => v.len(v.sub(g.solid.center, p)) < 0.5)) m.freeSlots.push(new THREE.Vector3(...p));
      }
    }
    if (org.layer === 'people' || org === techOrg) org.figs.filter(f => f.order === 1).forEach(f => m.drops.push(new THREE.Vector3(...f.solid.center)));
  }
  for (const [k, m] of Object.entries(marks)) {
    const g = layerMarks({ ...m, minY: b.min.y });
    g.children.filter(c => c.isPoints).forEach(p => latticeDots.push(p)); // for the "Lattice dots" toggle
    layers[k].add(g);
  }
  const space = buildSpace({ center, radius, minY: b.min.y, maxY: b.max.y, rings });
  layers.space.add(space.group);
  window.__layerRings = space.rings;
  b.expandByPoint(new THREE.Vector3(center.x + radius, b.min.y, center.z + radius));
  b.expandByPoint(new THREE.Vector3(center.x - radius, b.min.y, center.z - radius));
  window.__sceneBounds = b;
}
const layerRings = window.__layerRings;

// ---------------------------------------------------------------- describe (tag + info panel)
function describe(f) {
  const d = f.data || {};
  switch (f.type) {
    case 'person': return { title: d.name, subtitle: `${d.group} · ${d.role}` };
    case 'agent': return { title: d.name, subtitle: `${d.kind} agent · ${d.state} · ${d.runsOn}` };
    case 'skill': return { title: d.name, subtitle: `${f.group} skill · used by ${(d.agents || []).map(id => figById[id]?.data?.name || id).join(', ')}` };
    case 'task': return { title: d.name, subtitle: `${d.status} · ${Math.round(d.progress * 100)}% · ${d.priority}` };
    default: return { title: d.name, subtitle: `${d.type} · ${d.health} · ${d.tech}` };
  }
}

const info = document.getElementById('info');
function showInfo(f) {
  if (!f) { info.style.display = 'none'; return; }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const d = describe(f);
  const rels = links.filter(l => l.meta.a === f.id || l.meta.b === f.id).map(l => {
    const other = figById[l.meta.a === f.id ? l.meta.b : l.meta.a];
    return `<li>${esc(l.meta.rel)}: ${esc(other?.data?.name || other?.id)}</li>`;
  });
  const contacts = f.organism ? f.organism.figures.filter(g => g !== f && g.type !== 'skill')
    .map(g => [g, contactType(f.solid, g.solid)]).filter(([, c]) => c !== 'none')
    .map(([g, c]) => `<li>${c} contact: ${esc(g.data?.name || g.id)}</li>`) : [];
  info.innerHTML = `<div class="bar"><span>INSPECT / ${esc(f.type.toUpperCase())}</span><span>${esc(f.id)}</span></div><div class="body">` +
    `<h2>${esc(d.title)}</h2><p>${esc(d.subtitle)}</p>` +
    (f.data?.description ? `<p>${esc(f.data.description)}</p>` : '') +
    (contacts.length ? `<h3>touching</h3><ul>${contacts.join('')}</ul>` : '') +
    (rels.length ? `<h3>links</h3><ul>${rels.join('')}</ul>` : '') + '</div>';
  info.style.display = 'block';
}

const allFigures = [...organisms.flatMap(o => o.figures), ...taskLayer.cards];
// colour coding (decided 2026-12-13): every element highlights in its layer's colour
const layerColorOf = layer => STYLE.layerColors[layer === 'thirdParty' ? 'tech' : layer];
organisms.forEach(o => o.figures.forEach(f => { Object.defineProperty(f, 'layerColor', { get: () => layerColorOf(o.layer) }); }));
taskLayer.cards.forEach(c => { Object.defineProperty(c, 'layerColor', { get: () => STYLE.layerColors.tasks }); });
let editor = null; // set up below; while edit mode is on, the right panel edits instead of inspecting
const ui = setupInteraction({
  camera, renderer, figures: allFigures, links, describe, rings: layerRings,
  onSelect: f => (editor?.editing ? editor.onSelect(f) : showInfo(f)),
  onRingClick: r => { setFilter(r); editor?.onRing(r); },
});

// ---------------------------------------------------------------- layer rings as quick filters
// Click a hexagon ring, or a layer's name in the side panel: show only that layer.
// Click the same one again to show everything; another one switches the filter.
let activeFilter = null; // { id, label, layers, ring }
function applyFilter(spec) {
  activeFilter = spec && (!activeFilter || activeFilter.id !== spec.id) ? spec : null;
  layerRings.forEach(r => { r.active = !!activeFilter && activeFilter.ring === r; r.refresh(); });
  for (const k of ['people', 'tasks', 'tech', 'thirdParty']) {
    const on = !activeFilter || activeFilter.layers.includes(k);
    layers[k].visible = on;
    const cb = document.getElementById(`toggle-${k}`);
    if (cb) cb.checked = on;
  }
  ui.clear();
  updateLinkVisibility();
  document.getElementById('filter-state').textContent = activeFilter ? `filter: ${activeFilter.label.toLowerCase()}` : '';
}
function setFilter(ring) { applyFilter(ring ? { id: `ring:${ring.key}`, label: ring.label, layers: ring.layers, ring } : null); }
function clearFilterState() {
  activeFilter = null;
  layerRings.forEach(r => { r.active = false; r.refresh(); });
  document.getElementById('filter-state').textContent = '';
}

// ---------------------------------------------------------------- layer toggles (left panel)
const LAYER_UI = [
  ['skills', 'Skills', 'skill'], ['people', 'People and agents', 'person'], ['tasks', 'Tasks', 'tasks'], ['tech', 'Service body', 'service'],
  ['thirdParty', 'Third-party services', 'thirdParty'], ['links', 'Links', 'links'], ['threads', 'Contact threads', 'threads'], ['space', 'Space and lattice', 'space'], ['dots', 'Lattice dots', 'dots'],
];
// colour every element of one layer (null = back to its own colour)
function tintLayer(key, color) {
  const figs = key === 'tasks' ? taskLayer.cards : organisms.filter(o => o.layer === key).flatMap(o => o.figures);
  for (const f of figs) {
    const mats = f.isCard ? [f.object.children[1].material] : [f.material];
    mats.forEach(m => m.color.setHex(color ?? m.userData.baseColor));
  }
}
const panel = document.getElementById('layers');
for (const [key, label, icon] of LAYER_UI) {
  const id = `toggle-${key}`;
  const ringLayer = { skills: 'skills', people: 'people', tasks: 'tasks', tech: 'tech', thirdParty: 'tech' }[key];
  const sw = ringLayer ? ` data-layer="${ringLayer}" style="--c:#${STYLE.layerColors[ringLayer].toString(16).padStart(6, '0')}"` : '';
  panel.insertAdjacentHTML('beforeend', `<label${sw}><input type="checkbox" id="${id}" checked>${ICONS[icon]}<span>${label}</span></label>`);
  document.getElementById(id).addEventListener('change', e => {
    if (key === 'dots') { latticeDots.forEach(p => { p.visible = e.target.checked; }); return; }
    layers[key].visible = e.target.checked;
    if (activeFilter) clearFilterState();
    updateLinkVisibility();
  });
  // hovering a layer row lights up that layer's hexagon in the 3D view, in the layer colour
  const ring = layerRings.find(r => r.layers.includes(key));
  if (ring) {
    const row = document.getElementById(id).closest('label');
    row.addEventListener('mouseenter', () => { ring.hovered = ring.armed = true; ring.refresh(); tintLayer(key, ring.color); });
    row.addEventListener('mouseleave', () => { ring.hovered = ring.armed = false; ring.refresh(); tintLayer(key, null); });
    // checkbox = hide / show this layer; the rest of the row = show only this layer (same as clicking its hexagon)
    row.addEventListener('click', e => {
      if (e.target.tagName === 'INPUT') return;
      e.preventDefault();
      applyFilter({ id: `row:${key}`, label, layers: [key], ring });
    });
  }
}
// key: mini icons drawn from the same solids as the 3D figures
{
  const KEY = [
    ['person', 'octa', 'person'], ['agent', 'tetra', 'AI agent'], ['skill', 'sphere', 'AI skill (top layer)'],
    ['service', 'trunc-octa', 'service'], ['frontend', 'cube', 'frontend'], ['thirdParty', 'cubocta', 'third-party'],
    ['face', 'face contact', 'strongest'], ['edge', 'edge contact', 'medium'], ['point', 'point contact', 'same group'],
  ];
  const legend = document.getElementById('legend');
  if (legend) legend.innerHTML = KEY.map(([icon, shape, meaning]) => `<dt>${ICONS[icon]}<span>${shape}</span></dt><dd>${meaning}</dd>`).join('');
  document.querySelector('.switch input')?.insertAdjacentHTML('afterend', ICONS.activity);
}
function updateLinkVisibility() {
  for (const l of links) l.group.visible = l.meta.layers.every(k => layers[k].visible);
  for (const o of organisms) o.threads.object.visible = layers[o.layer].visible;
}

// ---------------------------------------------------------------- activity replay (real-time reflection, simulated)
const ticker = document.getElementById('ticker');
const pulses = [];
let evIndex = 0, evTimer = 0;
let replay = true;
document.getElementById('replay').addEventListener('change', e => { replay = e.target.checked; });
function fireEvent(ev) {
  const actor = figById[ev.agent] || figById[ev.people[0]];
  const target = figById[ev.task] || figById[ev.component] || figById[ev.people[1]];
  ticker.textContent = `${ev.time.slice(11, 16)} · ${ev.action} · ${ev.event}`;
  if (!actor || !target || actor === target) return;
  const l = new Link({ from: pos(actor), to: pos(target), meta: {}, tracked: false });
  l.setOpacity(0);
  layers.links.add(l.group);
  const p = new Pulse(l);
  layers.links.add(p.mesh);
  pulses.push(p);
}

// ---------------------------------------------------------------- camera fit + loop
function fit() {
  const b = window.__sceneBounds;
  const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  const r = s.length() * 0.5;
  // DEFAULT_ZOOM: Artem chose the old 166% view as the starting view (2026-12-13); it now reads as 100%
  const DEFAULT_ZOOM = 1.66;
  const dist = r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.aspect < 1 ? 0.66 / camera.aspect : 0.8) / DEFAULT_ZOOM;
  rig.position.copy(c).add(new THREE.Vector3(0.62, 0.42, 0.66).normalize().multiplyScalar(dist));
  controls.target.copy(c);
  centreLine = s.y;
  camera.near = dist / 100; camera.far = dist * 20; camera.updateProjectionMatrix();
}
fit();

// ---------------------------------------------------------------- view controls (bottom right): zoom in / out / reset
const ZOOM_STEP = 33; // each + / - click changes the zoom by 33 percentage points
const home = { pos: rig.position.clone(), target: controls.target.clone() };
const homeDist = home.pos.distanceTo(home.target);
const zoomLabel = document.getElementById('zoom-level');
let shownZoom = null; // zoom shown as % of the starting view (100% = reset position)
let camGoal = null; // { pos, target } the camera glides to
controls.minDistance = home.pos.distanceTo(home.target) * 0.2;
controls.maxDistance = home.pos.distanceTo(home.target) * 100 / ZOOM_STEP;
function zoomBy(sign) {
  controls.autoRotate = false;
  const from = camGoal ? camGoal : { pos: rig.position.clone(), target: controls.target.clone() };
  const dir = from.pos.clone().sub(from.target);
  const current = Math.round(homeDist / dir.length() * 100);
  const next = Math.max(ZOOM_STEP, current + sign * ZOOM_STEP);
  const d = THREE.MathUtils.clamp(homeDist * 100 / next, controls.minDistance, controls.maxDistance);
  camGoal = { pos: from.target.clone().add(dir.setLength(d)), target: from.target.clone() };
}
function resetView() {
  ui.clear();
  camGoal = { pos: home.pos.clone(), target: home.target.clone() };
}
document.getElementById('zoom-in').addEventListener('click', () => zoomBy(1));
document.getElementById('zoom-out').addEventListener('click', () => zoomBy(-1));
document.getElementById('zoom-reset').addEventListener('click', resetView);
controls.addEventListener('start', () => { camGoal = null; }); // user drags: stop gliding

// ---------------------------------------------------------------- hand gesture recognition (top right switch, off by default)
const orbitSph = new THREE.Spherical(), orbitOff = new THREE.Vector3();
function orbitBy(dTheta, dPhi) { // rotate the camera around the target, like a mouse drag
  orbitOff.copy(rig.position).sub(controls.target);
  orbitSph.setFromVector3(orbitOff);
  orbitSph.theta -= dTheta;
  orbitSph.phi = THREE.MathUtils.clamp(orbitSph.phi - dPhi, controls.minPolarAngle + 0.01, controls.maxPolarAngle - 0.01);
  orbitSph.makeSafe();
  rig.position.copy(controls.target).add(orbitOff.setFromSpherical(orbitSph));
}
setupGestures({
  canvas: renderer.domElement,
  hoverAt: ev => ui.hoverAt(ev),
  clickAt: ev => ui.clickAt(ev),
  orbitBy,
  onDragStart: () => { controls.autoRotate = false; camGoal = null; },
  resetView,
  onActive: on => { viewShift.goal = on ? 0.1 : 0; }, // camera window on: scene pivot 10% of the screen right of the middle
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  applyViewShift();
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  setLineResolution(window.innerWidth, window.innerHeight); // 2px edges stay 2px
});

// Screen-space shift of the whole scene (0.1 = pivot 10% of the screen width right of the middle), eased
const viewShift = { now: 0, goal: 0 };
function applyViewShift() {
  const w = window.innerWidth, h = window.innerHeight;
  if (Math.abs(viewShift.now) < 1e-4) camera.clearViewOffset();
  else camera.setViewOffset(w, h, -viewShift.now * w, 0, w, h);
}

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  let moving = false;
  for (const f of allFigures) {
    if (f.object.position.distanceToSquared(f.target) > 1e-6) {
      f.object.position.lerp(f.target, 1 - Math.pow(0.002, dt));
      moving = true;
    }
  }
  if (moving || !window.__linksBuilt) {
    links.forEach(l => l.update());
    organisms.forEach(o => o.threads.update());
    window.__linksBuilt = true;
  }
  if (replay) {
    evTimer += dt;
    if (evTimer > 2.6) { evTimer = 0; fireEvent(data.activity[evIndex++ % data.activity.length]); }
  }
  for (let i = pulses.length - 1; i >= 0; i--) {
    pulses[i].link.update();
    if (!pulses[i].step(dt)) {
      layers.links.remove(pulses[i].mesh, pulses[i].link.group);
      pulses.splice(i, 1);
    }
  }
  layerRings.forEach(r => r.update(Math.min(rawDt, 0.3))); // real time, so the fade lasts 0.3 s even at low frame rates
  if (camGoal) {
    const t = 1 - Math.pow(0.0015, dt);
    rig.position.lerp(camGoal.pos, t);
    controls.target.lerp(camGoal.target, t);
    if (rig.position.distanceToSquared(camGoal.pos) < 1e-4) camGoal = null;
  }
  if (viewShift.now !== viewShift.goal) {
    viewShift.now += (viewShift.goal - viewShift.now) * (1 - Math.pow(0.002, dt));
    if (Math.abs(viewShift.goal - viewShift.now) < 1e-4) viewShift.now = viewShift.goal;
    applyViewShift();
  }
  controls.update();
  placeCamera();
  const zoom = Math.round(homeDist / rig.position.distanceTo(controls.target) * 100);
  if (zoom !== shownZoom) { shownZoom = zoom; zoomLabel.textContent = `${zoom}%`; }
  faceCamera(camera);
  renderer.render(scene, camera);
});

// handy for debugging in the browser console: __app.ui.select(__app.figById.daniel)
// ---------------------------------------------------------------- edit mode (top right)
editor = setupEditor({
  ui, describe, loaded: loadedSettings,
  onApplied: () => { if (THEME === 'green') { applyOverrides(GREEN); restyleTracked(); } applySceneStyle(); rethickenFigures(); links.forEach(l => l.setColor(null)); ui.refresh(); },
  onToggle: on => { if (on) info.style.display = 'none'; else showInfo(ui.getSelected()); },
});

window.__app = { ui, figById, organisms, links, camera, rig, controls, viewShift, setFilter, layerRings, editor };
window.__ready = true;
