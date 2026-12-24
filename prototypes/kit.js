// Building kit shared by all organism prototypes: line drawing, spheres, and the element roles.
// Every structure is made of the same 7 roles, so the nine versions can be compared.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export const CONFIG = {
  spacing: 9.4,        // distance between structures on the 3x3 surface
  white: 0xffffff,     // the only colour used for structure, lines and objects
  faceOpacity: 0.07,   // faint glass faces of solids
  lineOpacity: 0.95,
  frameOpacity: 0.3,   // big containers (membrane, rib cage, belt), so they don't hide what is inside
  dimOpacity: 0.08,    // everything that is not hovered / selected
  width: { core: 1.7, organ: 1.6, addon: 1.3, actor: 2.3, frame: 1, process: 1.1 }, // line width, px
  beat: 1.1,           // core pulses per second
  flow: 0.09,          // speed of the blood stream (share of the path per second)
  spin: 0.05,          // slow rotation of each structure, radians per second
};

export const ROLES = {
  core: 'Core', organ: 'Organs', addon: 'Addons', business: 'Business', user: 'User', ai: 'AI', process: 'Processes',
};

// Test content: the shared project (data/tracery.json), the same in all nine versions
const data = await fetch(new URL('../data/tracery.json', import.meta.url)).then(r => r.json());
const partIndex = id => data.parts.findIndex(p => p.id === id);
const partOf = component => partIndex(data.components.find(c => c.id === component).part);
export const ORGANS = data.parts.map(p => p.name);
const ORGAN_NOTES = data.parts.map(p => p.description);
export const ADDONS = data.components.filter(c => c.type === 'Third-party') // third-party services; `organ` = the organ they plug into
  .map(c => ({ name: c.name, organ: partIndex(c.supports), note: c.description }));
// Who is responsible -> what is done -> which organ it develops: the first task of each part
const roleOf = task => task.agent ? 'ai' : data.people.find(p => p.id === task.assignees[0]).group === 'Clients and users' ? 'user' : 'business';
export const PROCESSES = data.parts.map((_, i) => data.tasks.find(t => partOf(t.components[0]) === i))
  .map((t, i) => ({ name: t.name, by: roleOf(t), organ: i }));

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2;

// Repeatable random numbers: the same structure every time the page opens
export function rng(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

// ------------------------------------------------------------ line helpers (all return [x,y,z, x,y,z, ...] pairs)
export function path(pts, closed = false) {
  const out = [];
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    out.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
  return out;
}
export const circle = (r, n = 64, map = a => V(Math.cos(a) * r, 0, Math.sin(a) * r)) =>
  path(Array.from({ length: n }, (_, i) => map(i / n * TAU, r)), true);
export const curve = (pts, n = 60) => new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoints(n);
export const edges = (geo, angle = 1) => Array.from(new THREE.EdgesGeometry(geo, angle).attributes.position.array);
export const wire = geo => Array.from(new THREE.WireframeGeometry(geo).attributes.position.array);
export function moved(seg, p, scale = 1, quat = null) {
  const out = [], v = V(0, 0, 0);
  for (let i = 0; i < seg.length; i += 3) {
    v.set(seg[i], seg[i + 1], seg[i + 2]).multiplyScalar(scale);
    if (quat) v.applyQuaternion(quat);
    out.push(v.x + p.x, v.y + p.y, v.z + p.z);
  }
  return out;
}
export const fib = (i, n) => { // even points on a sphere
  const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963;
  return V(Math.cos(a) * r, y, Math.sin(a) * r);
};

// ------------------------------------------------------------ spheres: every object is one, the line pattern shows its role
export function globe(r, rings, meridians) { // rings = horizontal circles, meridians = full vertical circles
  let s = [];
  for (let i = 1; i <= rings; i++) { const a = -Math.PI / 2 + i / (rings + 1) * Math.PI; s = s.concat(moved(circle(r * Math.cos(a), 40), V(0, r * Math.sin(a), 0))); }
  for (let i = 0; i < meridians; i++) { const b = i / meridians * Math.PI; s = s.concat(circle(r, 40, t => V(Math.cos(t) * r * Math.cos(b), Math.sin(t) * r, Math.cos(t) * r * Math.sin(b)))); }
  return s;
}
export const mesh = r => wire(new THREE.IcosahedronGeometry(r, 3));
export const PATTERN = {
  core: r => mesh(r),            // fine triangle net
  organ: r => globe(r, 1, 2),    // three crossing circles
  business: r => globe(r, 5, 0), // horizontal rings
  user: r => globe(r, 0, 4),     // vertical rings
  ai: r => globe(r, 1, 0),       // filled ball with one ring
  addon: r => globe(r, 1, 1),    // small, with an orbit around it
};
const FILL = { core: 0.05, organ: 0.12, business: 0.1, user: 0.1, ai: 0.85, addon: 0.12 };

// ------------------------------------------------------------ one structure
const beadGeo = new THREE.SphereGeometry(1, 10, 8);
const cellGeo = new THREE.TorusGeometry(1, 0.42, 8, 18); // a process travels as a small ring
const lineMats = new Set();
export function setResolution(w, h) { lineMats.forEach(m => m.resolution.set(w, h)); }
export function setLineScale(k) { lineMats.forEach(m => { m.linewidth = m.userData.w * k; }); } // thinner lines from far away

export class Structure {
  constructor(idea) {
    Object.assign(this, { idea, elements: [], updates: [], flows: [], organs: [], actors: {} });
    this.group = new THREE.Group();
    this.body = new THREE.Group(); // the part that turns slowly
    this.group.add(this.body);
  }

  // The basic call: an element with a role, white lines, optional glass faces and a hit zone
  add(role, name, { seg, geo, pos = V(0, 0, 0), width, opacity = CONFIG.lineOpacity, face = CONFIG.faceOpacity, hit, note = '', frame = false, quat }) {
    const g = new THREE.Group();
    g.position.copy(pos);
    if (quat) g.quaternion.copy(quat);
    const el = { role, name, note, group: g, structure: this, mats: [], frame, level: 1 };
    const w = width ?? (CONFIG.width[role] || CONFIG.width.actor);
    const lg = new LineSegmentsGeometry().setPositions(seg || edges(geo));
    const lm = new LineMaterial({ color: CONFIG.white, linewidth: w, transparent: true, opacity, depthWrite: false });
    lm.userData.w = w;
    lineMats.add(lm);
    el.mats.push({ m: lm, base: opacity });
    g.add(new LineSegments2(lg, lm));
    if (geo && face) {
      const fm = new THREE.MeshBasicMaterial({ color: CONFIG.white, transparent: true, opacity: face, depthWrite: false, side: THREE.DoubleSide });
      el.mats.push({ m: fm, base: face });
      g.add(new THREE.Mesh(geo, fm));
    }
    const hg = hit || geo;
    if (hg) {
      const h = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
      h.userData.el = el;
      g.add(h);
      el.hit = h;
    }
    this.body.add(g);
    this.elements.push(el);
    return el;
  }

  sphere(role, name, r, pos, opts = {}) {
    return this.add(role, name, { geo: new THREE.SphereGeometry(r, 24, 16), seg: PATTERN[role](r), pos, face: FILL[role], ...opts });
  }

  core(r, pos) { return this.sphere('core', 'Core', r, pos, { note: 'keeps the whole organism alive', width: 1, opacity: 0.6 }); }

  organ(i, r, pos) { this.organs[i] = pos.clone(); return this.sphere('organ', ORGANS[i], r, pos, { note: ORGAN_NOTES[i] }); }

  // Third-party service: a small sphere with an orbit, and a ring (the connection settings) on the line to its organ
  addon(i, pos) {
    const a = ADDONS[i], target = this.organs[a.organ].clone().sub(pos), ring = 0.34, half = target.clone().multiplyScalar(0.5);
    const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, 0.35)), along = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), target.clone().normalize());
    const seg = [...PATTERN.addon(0.18), ...moved(circle(ring, 40), V(0, 0, 0), 1, tilt), ...path([V(0, 0, 0), target]), ...moved(circle(0.1, 20), half, 1, along)];
    const el = this.sphere('addon', a.name, 0.18, pos, { seg, note: a.note, hit: new THREE.SphereGeometry(ring, 10, 8) });
    el.organOf = ORGANS[a.organ];
    return el;
  }

  // People and AI: the same size everywhere, told apart by the line pattern
  actor(role, pos) {
    const name = { business: 'Business representative', user: 'User representative', ai: 'AI representative' }[role];
    this.actors[role] = pos.clone();
    return this.sphere(role, name, 0.3, pos, { width: 1.8, note: 'responsible for processes', hit: new THREE.SphereGeometry(0.38, 10, 8) });
  }

  // Process i: a line from the responsible person to the organ, with the blood stream running in it.
  // style: line | dash | rings | double
  process(i, pts, style = 'line', smooth = true) {
    const p = PROCESSES[i];
    const c = smooth ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : polyline(pts);
    const n = 90, samples = c.getSpacedPoints(n);
    let seg = path(samples);
    if (style === 'dash') seg = samples.flatMap((q, k) => k % 2 || k === n ? [] : [...q.toArray(), ...samples[k + 1].toArray()]);
    if (style === 'double') seg = [-0.035, 0.035].flatMap(o => path(samples.map(q => q.clone().add(V(o, o, o)))));
    if (style === 'rings') {
      for (let k = 6; k < n - 3; k += 7) {
        const t = samples[k + 1].clone().sub(samples[k]).normalize();
        seg = seg.concat(moved(circle(0.075, 14), samples[k], 1, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), t)));
      }
    }
    const el = this.add('process', p.name, {
      seg, opacity: 0.6,
      hit: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(samples.filter((_, k) => k % 3 === 0)), 40, 0.09, 5),
    });
    el.by = p.by; el.organ = p.organ;
    const wm = new THREE.MeshBasicMaterial({ color: CONFIG.white, transparent: true });
    el.mats.push({ m: wm, base: 1 });
    const dots = new THREE.InstancedMesh(beadGeo, wm, 6);
    const cell = new THREE.Mesh(cellGeo, wm);
    cell.scale.setScalar(0.075);
    dots.frustumCulled = false;
    el.group.add(dots, cell);
    this.flows.push({ samples, dots, cell, offset: i * 0.17 });
    return el;
  }

  update(t) {
    const m = _m, up = _up;
    for (const f of this.flows) {
      const at = (u, out) => { const x = (u % 1) * (f.samples.length - 1), k = Math.floor(x); return out.lerpVectors(f.samples[k], f.samples[Math.min(k + 1, f.samples.length - 1)], x - k); };
      const u = t * CONFIG.flow + f.offset;
      at(u, f.cell.position); at(u + 0.012, _b);
      _b.sub(f.cell.position);
      if (_b.lengthSq() > 1e-8) f.cell.quaternion.setFromUnitVectors(up, _b.normalize());
      for (let k = 0; k < 6; k++) {
        const uu = u + (k + 1) / 7, fr = uu % 1;
        at(uu, _b);
        const s = 0.026 * Math.min(1, fr * 12, (1 - fr) * 12);
        m.makeScale(s, s, s).setPosition(_b);
        f.dots.setMatrixAt(k, m);
      }
      f.dots.instanceMatrix.needsUpdate = true;
    }
    this.updates.forEach(fn => fn(t));
  }

  // Two quick pulses and a rest
  beat(el, amount = 0.06) {
    this.updates.push(t => {
      const x = (t * CONFIG.beat) % 1;
      const k = Math.exp(-(((x - 0.12) / 0.06) ** 2)) + 0.6 * Math.exp(-(((x - 0.34) / 0.07) ** 2));
      el.group.scale.setScalar(1 + amount * k);
    });
  }
}
const _m = new THREE.Matrix4(), _b = V(0, 0, 0), _up = V(0, 0, 1);

function polyline(pts) { const c = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(pts[i - 1], pts[i])); c.getSpacedPoints = n => Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n)); return c; }
