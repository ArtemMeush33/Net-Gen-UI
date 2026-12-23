// Building kit shared by all organism prototypes: line drawing, solids, and the element roles.
// Every structure is made of the same 7 roles, so the nine versions can be compared.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

export const CONFIG = {
  spacing: 8.4,        // distance between structures on the 3x3 surface
  white: 0xffffff,     // the only colour used for structure, lines and objects
  faceOpacity: 0.07,   // faint glass faces of solids
  lineOpacity: 0.95,
  frameOpacity: 0.3,   // big containers (membrane, rib cage, belt), so they don't hide what is inside
  dimOpacity: 0.08,    // everything that is not hovered / selected
  width: { core: 1.7, organ: 1.6, addon: 1.3, actor: 2.3, frame: 1, process: 1.1 }, // line width, px
  beat: 1.1,           // heartbeats per second
  flow: 0.09,          // speed of the blood stream (share of the path per second)
  spin: 0.05,          // slow rotation of each structure, radians per second
};

export const ROLES = {
  core: 'Core', organ: 'Organs', addon: 'Addons', business: 'Business', user: 'User', ai: 'AI', process: 'Processes',
};

// Test content, the same in all nine versions (from the Dishly test case)
export const ORGANS = ['Orders', 'Payments', 'Delivery', 'Notifications', 'Menu', 'Sign-in'];
export const ADDONS = [ // third-party services; `organ` = the organ they plug into
  { name: 'Stripe', organ: 1, note: 'holds the payment connection settings' },
  { name: 'Google Maps', organ: 2, note: 'holds the map connection settings' },
  { name: 'Twilio', organ: 3, note: 'holds the messaging connection settings' },
];
export const PROCESSES = [ // who is responsible -> what is done -> which organ it develops
  { name: 'Approve launch readiness', by: 'business', organ: 0 },
  { name: 'Test checkout end to end', by: 'user', organ: 1 },
  { name: 'Build live courier location', by: 'ai', organ: 2 },
  { name: 'Fix delayed notifications', by: 'ai', organ: 3 },
  { name: 'Add menu photo upload', by: 'business', organ: 4 },
  { name: 'Try the new sign-in', by: 'user', organ: 5 },
];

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

// ------------------------------------------------------------ solids
const signs = (list) => list.flatMap(([x, y, z]) => {
  const o = [];
  for (const a of x ? [1, -1] : [1]) for (const b of y ? [1, -1] : [1]) for (const c of z ? [1, -1] : [1]) o.push(V(x * a, y * b, z * c));
  return o;
});
const hull = (list, r) => { const p = signs(list), m = Math.max(...p.map(v => v.length())); return new ConvexGeometry(p.map(v => v.multiplyScalar(r / m))); };
export const SOLID = {
  tetra: r => new THREE.TetrahedronGeometry(r),
  octa: r => new THREE.OctahedronGeometry(r),
  cube: r => new THREE.BoxGeometry(r * 1.155, r * 1.155, r * 1.155),
  icosa: r => new THREE.IcosahedronGeometry(r),
  dodeca: r => new THREE.DodecahedronGeometry(r),
  cubocta: r => hull([[1, 1, 0], [1, 0, 1], [0, 1, 1]], r),
  truncOcta: r => hull([[0, 1, 2], [0, 2, 1], [1, 0, 2], [2, 0, 1], [1, 2, 0], [2, 1, 0]], r),
  rhombic: r => hull([[1, 1, 1], [2, 0, 0], [0, 2, 0], [0, 0, 2]], r),
  prism: (r, h, n = 6) => new THREE.CylinderGeometry(r, r, h, n),
  bipyramid: (r, h, n = 6) => new THREE.LatheGeometry([new THREE.Vector2(0.001, -h), new THREE.Vector2(r, 0), new THREE.Vector2(0.001, h)], n),
  capsule: (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10),
  ball: (r, d = 1) => new THREE.IcosahedronGeometry(r, d),
};

// ------------------------------------------------------------ one structure
const beadGeo = new THREE.SphereGeometry(1, 10, 8);
const cellGeo = new THREE.TorusGeometry(1, 0.42, 8, 18); // a process travels as a blood cell
const lineMats = new Set();
export function setResolution(w, h) { lineMats.forEach(m => m.resolution.set(w, h)); }
export function setLineScale(k) { lineMats.forEach(m => { m.linewidth = m.userData.w * k; }); } // thinner lines from far away

export class Structure {
  constructor(name, idea) {
    Object.assign(this, { name, idea, elements: [], updates: [], flows: [], organs: [], actors: {} });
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

  core(opts) { this.coreEl = this.add('core', 'Core', { note: 'keeps the whole organism alive', ...opts }); return this.coreEl; }

  // Organ i; `stem` = points of a line that ties it to the core
  organ(i, geo, pos, { stem, seg, quat, note } = {}) {
    let s = seg || edges(geo);
    if (stem) { // stem points are in structure space, the organ is drawn around its own centre
      const inv = quat ? quat.clone().invert() : null;
      s = s.concat(path(stem.map(p => { const q = p.clone().sub(pos); return inv ? q.applyQuaternion(inv) : q; })));
    }
    const el = this.add('organ', ORGANS[i], { geo, seg: s, pos, quat, note: note || 'component of the project' });
    this.organs[i] = pos.clone();
    return el;
  }

  // Third-party service: a satellite with its own ring and a plug on the line to its organ
  addon(i, pos, { geo = SOLID.cubocta(0.2), bend = null, ring = 0.34 } = {}) {
    const a = ADDONS[i], target = this.organs[a.organ];
    const line = bend ? curve([pos, bend, target], 24) : [pos, target];
    const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0, 0.35));
    const plug = line.length > 2 ? line[12] : pos.clone().lerp(target, 0.5);
    let s = edges(geo).concat(moved(circle(ring, 40), V(0, 0, 0), 1, tilt));
    s = s.concat(path(line.map(p => p.clone().sub(pos)))).concat(moved(edges(SOLID.cube(0.09)), plug.clone().sub(pos)));
    const el = this.add('addon', a.name, { geo, seg: s, pos, note: `third-party service, ${a.note}`, hit: new THREE.SphereGeometry(ring, 10, 8) });
    el.organOf = ORGANS[a.organ];
    return el;
  }

  // Business = cube, user = octahedron, AI = tetrahedron. Fixed in all versions, so people are recognised at once.
  actor(role, pos, { scale = 1, extra } = {}) {
    const geo = { business: SOLID.cube(0.3), user: SOLID.octa(0.33), ai: SOLID.tetra(0.36) }[role];
    if (scale !== 1) geo.scale(scale, scale, scale);
    const name = { business: 'Business representative', user: 'User representative', ai: 'AI representative' }[role];
    const el = this.add(role, name, { geo, seg: extra ? edges(geo).concat(extra) : undefined, pos, face: 0.2, note: 'responsible for processes', hit: new THREE.SphereGeometry(0.38 * scale, 10, 8) });
    this.actors[role] = pos.clone();
    return el;
  }

  // Process i: a line from the responsible person to the organ, with the blood stream running in it.
  // style: line | dash | vessel (tube rings) | double
  process(i, pts, style = 'line', smooth = true) {
    const p = PROCESSES[i];
    const c = smooth ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : polyline(pts);
    const n = 90, samples = c.getSpacedPoints(n);
    let seg = path(samples);
    if (style === 'dash') seg = samples.flatMap((q, k) => k % 2 || k === n ? [] : [...q.toArray(), ...samples[k + 1].toArray()]);
    if (style === 'double') seg = [-0.035, 0.035].flatMap(o => path(samples.map(q => q.clone().add(V(o, o, o)))));
    if (style === 'vessel') {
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

  // Two quick beats and a rest, like a heart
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
