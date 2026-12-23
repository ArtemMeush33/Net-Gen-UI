// Score table and the 3D preview of one project inside one form
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PROJECTS, expand } from './projects.js';
import { FORM_NAMES, layout } from './layouts.js';
import { METRICS } from './metrics.js';
import { PATTERN } from '../kit.js';

const { scores, trust } = await (await fetch('./results.json')).json();
const label = f => `Experiment ${FORM_NAMES.indexOf(f) + 1}`;
const $ = id => document.getElementById(id);
const heat = (v, lo, hi) => { const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); return `background:rgba(238,243,239,${(0.05 + 0.87 * t ** 1.5).toFixed(2)});color:${t > 0.46 ? '#0c241e' : '#eef3ef'}`; };

$('scores').innerHTML = `<thead><tr><th>Project type</th>${FORM_NAMES.map((f, i) => `<th>${i + 1}</th>`).join('')}</tr></thead><tbody>${PROJECTS.map(p => {
  const best = Math.max(...FORM_NAMES.map(f => scores[p.id][f].score));
  return `<tr><th scope="row"><b>${p.name}</b><span>${p.shape}</span></th>${FORM_NAMES.map(f => { const v = scores[p.id][f].score; return `<td><button class="cell${v === best ? ' best' : ''}" data-p="${p.id}" data-f="${f}" aria-pressed="false" aria-label="${p.name} in ${label(f)}: ${v}" style="${heat(v, 52, 88)}">${v}</button></td>`; }).join('')}</tr>`;
}).join('')}</tbody>`;
const avg = (f, m) => { const v = PROJECTS.map(p => scores[p.id][f].metrics[m]).filter(x => x !== null); return Math.round(v.reduce((a, b) => a + b) / v.length); };
$('strengths').innerHTML = `<thead><tr><th>Metric</th>${FORM_NAMES.map((f, i) => `<th>${i + 1}</th>`).join('')}</tr></thead><tbody>${Object.entries(METRICS).map(([m, d]) => {
  const v = FORM_NAMES.map(f => avg(f, m)), lo = Math.min(...v), hi = Math.max(...v);
  return `<tr><th scope="row"><b>${d.name}</b></th>${v.map(x => `<td><div class="val" style="${heat(x, lo - 8, hi)}">${x}</div></td>`).join('')}</tr>`; }).join('')}</tbody>`;
$('metrics').innerHTML = Object.values(METRICS).map(m => `<div><dt>${m.name}</dt><dd>${m.ask}<br>${m.how}</dd></div>`).join('');

// ------------------------------------------------------------ 3D preview
const box = $('view'), renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); box.appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50), controls = new OrbitControls(camera, renderer.domElement);
camera.position.set(0.6, 1.5, 4.1);
Object.assign(controls, { enableDamping: true, enableZoom: false, enablePan: false, autoRotate: !matchMedia('(prefers-reduced-motion: reduce)').matches, autoRotateSpeed: 0.8 });
const BALL = new THREE.SphereGeometry(1, 20, 14);
const EDGE = Object.fromEntries(Object.entries(PATTERN).map(([k, f]) => [k, new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(k === 'core' ? f(1).filter((_, i) => i % 12 < 6) : f(1), 3))]));
const lineMat = o => new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false });
const MAT = { solid: new THREE.MeshBasicMaterial({ color: 0xffffff }), process: lineMat(0.6), link: lineMat(0.3), addon: lineMat(0.35), edge: lineMat(0.95), fill: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false }) };
let group = null, nodes = [];
function show(pid, form) {
  const p = PROJECTS.find(x => x.id === pid), r = scores[pid][form], L = layout(form, expand(p));
  document.querySelectorAll('.cell').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === pid && b.dataset.f === form)));
  $('d-title').textContent = `${p.name} in ${label(form).toLowerCase()}: ${r.score}`;
  $('d-about').textContent = `${p.about} ${p.organs.length} organs, ${Object.values(p.people).reduce((a, b) => a + b)} people, ${p.addons.length} addon${p.addons.length === 1 ? '' : 's'}.`;
  $('bars').innerHTML = Object.entries(METRICS).map(([k, m]) => { const v = r.metrics[k]; return `<div class="bar" title="${m.ask}"><span>${m.name}</span><i style="--v:${v ?? 0}%"></i><em>${v ?? 'n/a'}</em></div>`; }).join('');
  const t = trust[pid];
  $('d-trust').textContent = `${label(t.best)} is the best fit for this type. It stays first in ${t.stays}% of tests with random metric weights.`;
  if (group) { scene.remove(group); group.traverse(o => { if (o.userData.own) o.geometry.dispose(); }); }
  group = new THREE.Group(); nodes = L.nodes;
  for (const kind of ['link', 'addon', 'process']) {
    const v = L.lines.filter(l => l.kind === kind).flatMap(l => l.pts.slice(1).flatMap((q, i) => [...l.pts[i], ...q]));
    const o = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), MAT[kind]); o.userData.own = true; group.add(o);
  }
  L.nodes.forEach(n => { const g = new THREE.Group(); g.position.set(...n.p); g.scale.setScalar(n.r); g.add(new THREE.LineSegments(EDGE[n.role], MAT.edge), new THREE.Mesh(BALL, n.role === 'ai' ? MAT.solid : MAT.fill)); group.add(g); });
  scene.add(group);
}
$('scores').addEventListener('click', e => { const b = e.target.closest('.cell'); if (b) show(b.dataset.p, b.dataset.f); });
const v = new THREE.Vector3();
box.addEventListener('pointermove', e => { // name of the nearest element
  const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = [18, null];
  nodes.forEach(n => { v.set(...n.p).project(camera); const d = Math.hypot((v.x + 1) / 2 * r.width - x, (1 - v.y) / 2 * r.height - y); if (d < best[0]) best = [d, n]; });
  $('tip').style.display = best[1] ? 'block' : 'none';
  if (best[1]) { $('tip').textContent = best[1].name; $('tip').style.transform = `translate(${Math.min(x + 12, r.width - 150)}px, ${y + 14}px)`; }
});
box.addEventListener('pointerleave', () => { $('tip').style.display = 'none'; });
new ResizeObserver(() => { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 36 : 30; camera.updateProjectionMatrix(); }).observe(box);
show('app', 'Tree');
renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });
