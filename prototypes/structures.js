// The nine organisms. Each function builds one version from the same content (see kit.js),
// so only the FORM changes. y = 0 is the floor.
import * as THREE from 'three';
import { Structure, SOLID, PROCESSES, V, TAU, CONFIG, rng, path, circle, curve, edges, wire, moved, fib } from './kit.js';

const quat = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const aim = d => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
const frameOpts = { width: CONFIG.width.frame, opacity: CONFIG.frameOpacity, frame: true };
const ADDON_ORGAN = [1, 2, 3];

// 1. Planet with a belt: organs stand on the core, people live on the belt
function saturn() {
  const S = new Structure('Saturn', 'The core is a planet and organs stand on its surface. People live on the belt, and processes travel along it before they land.');
  const c = V(0, 2.4, 0), q = quat(0.3, 0, -0.32), R = 1.0;
  S.beat(S.core({ geo: SOLID.ball(R, 3), seg: wire(SOLID.ball(R, 3)), pos: c, width: 0.9, opacity: 0.45, face: 0.05 }), 0.025);
  const shapes = [SOLID.truncOcta(0.3), SOLID.dodeca(0.28), SOLID.prism(0.24, 0.42), SOLID.icosa(0.28), SOLID.cubocta(0.3), SOLID.prism(0.25, 0.35, 5)];
  for (let i = 0; i < 6; i++) { const d = fib(i, 6); S.organ(i, shapes[i], d.clone().multiplyScalar(R + 0.24).add(c), { quat: aim(d) }); }
  const on = (r, a) => V(Math.cos(a) * r, 0, Math.sin(a) * r).applyQuaternion(q).add(c);
  let belt = [];
  [1.62, 1.72, 1.86, 2.04, 2.1, 2.26].forEach(r => { belt = belt.concat(circle(r, 110, a => on(r, a))); });
  for (let i = 0; i < 90; i++) belt = belt.concat(path([on(1.86, i / 90 * TAU), on(1.91 + 0.06 * (i % 3), i / 90 * TAU)]));
  S.add('process', 'Process belt', { seg: belt, note: 'the lane every process travels on', ...frameOpts, opacity: 0.45 });
  const ang = { business: 0.4, user: 2.5, ai: 4.6 };
  for (const r in ang) S.actor(r, on(2.26, ang[r]));
  PROCESSES.forEach((p, i) => {
    const o = S.organs[p.organ], l = o.clone().sub(c).applyQuaternion(q.clone().invert()), a0 = ang[p.by];
    let da = Math.atan2(l.z, l.x) - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
    const pts = [on(2.26, a0)];
    for (let k = 1; k <= 6; k++) pts.push(on(2.08 - 0.05 * k, a0 + da * k / 6));
    pts.push(o.clone().sub(c).setLength(1.6).add(c), o);
    S.process(i, pts);
  });
  [[2.1, 1.5, 1.0], [-2.0, 1.6, -0.9], [0.5, -1.75, 1.7]].forEach((p, i) => S.addon(i, V(...p).add(c), { bend: V(...p).multiplyScalar(0.8).add(c).add(V(0, 0.2, 0)) }));
  return S;
}

// 2. Heart: a pumping core, organs fed by vessels
function heart() {
  const S = new Structure('Heart', 'The core is a beating heart. Every process passes through it and reaches its organ through a vessel.');
  const c = V(0, 2.35, 0), k = 0.062;
  const pt = (t, f) => { // f from 0 (front) to PI (back)
    const s = Math.sin(f);
    return V(16 * Math.sin(t) ** 3 * k * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k * s, Math.cos(f) * 0.62);
  };
  let seg = [];
  for (let j = 1; j < 10; j++) seg = seg.concat(circle(1, 60, t => pt(t, j / 10 * Math.PI)));
  for (let i = 0; i < 18; i++) seg = seg.concat(path(Array.from({ length: 21 }, (_, j) => pt(i / 18 * TAU, j / 20 * Math.PI))));
  S.beat(S.core({ seg, pos: c, width: 1.1, opacity: 0.7, hit: new THREE.SphereGeometry(0.8, 14, 10) }), 0.09);
  const at = [[-1.75, 1.0, 0.5], [1.75, 0.9, 0.6], [1.6, -0.95, -0.4], [0.25, -1.75, 0.5], [-1.5, -1.0, 0.7], [-0.4, 0.5, -1.8]];
  at.forEach((p, i) => {
    const pos = V(...p).add(c), g = SOLID.ball(0.32, 1);
    g.scale(1, [1.35, 0.8, 1.2, 0.75, 1.4, 1][i], [0.8, 1.1, 0.7, 1.1, 0.8, 1][i]);
    S.organ(i, g, pos, { quat: aim(V(...p)) });
  });
  const top = c.clone().add(V(0, 0.45, 0));
  S.actor('business', c.clone().add(V(-0.95, 2.0, 0)));
  S.actor('ai', c.clone().add(V(0, 2.3, -0.3)));
  S.actor('user', c.clone().add(V(0.95, 2.0, 0)));
  PROCESSES.forEach((p, i) => {
    const a = S.actors[p.by], o = S.organs[p.organ], d = o.clone().sub(c);
    S.process(i, [a, a.clone().lerp(top, 0.45).add(V(0, 0.25, 0.1 * (i % 2))), top, c, d.clone().multiplyScalar(0.55).add(c).add(V(0, 0.22, 0)), o], 'vessel');
  });
  [[2.55, 1.9, 0.5], [2.5, -1.5, -0.7], [1.2, -2.0, 1.3]].forEach((p, i) => S.addon(i, V(...p).add(c)));
  return S;
}

// 3. Human body: skeleton, heart in the chest, people as head and hands
function body() {
  const S = new Structure('Body', 'A standing figure with the core as its heart and organs in the torso. Business and user are the hands. AI is the head.');
  const spine = y => V(0, y, -0.22 + 0.13 * Math.sin((y - 1.6) * 2.4));
  let sk = [];
  for (let i = 0; i < 13; i++) { const y = 1.75 + i * 0.17; sk = sk.concat(moved(edges(SOLID.prism(0.1, 0.09)), spine(y))); }
  for (let i = 0; i < 6; i++) { // ribs
    const y = 2.5 + i * 0.2, w = 0.72 - Math.abs(i - 2.2) * 0.07;
    for (const s of [1, -1]) sk = sk.concat(path(curve([spine(y), V(s * w * 0.8, y + 0.04, -0.3), V(s * w, y - 0.08, 0.05), V(s * w * 0.55, y - 0.2, 0.42), V(s * 0.06, y - 0.16, 0.48)], 22)));
  }
  sk = sk.concat(moved(circle(0.5, 36, a => V(Math.cos(a) * 0.52, Math.sin(a * 2) * 0.07, Math.sin(a) * 0.32)), V(0, 1.62, 0)));
  const sh = s => V(s * 0.85, 3.7, 0), elb = s => V(s * 1.45, 3.0, 0.15), hand = s => V(s * 1.95, 3.55, 0.6);
  sk = sk.concat(path(curve([sh(-1), V(0, 3.78, -0.1), sh(1)], 14)));
  for (const s of [1, -1]) {
    sk = sk.concat(path([sh(s), elb(s), hand(s)]), path([V(s * 0.42, 1.6, 0), V(s * 0.52, 0.85, 0.12), V(s * 0.5, 0.06, 0), V(s * 0.55, 0.04, 0.35)]));
    for (const j of [sh(s), elb(s), V(s * 0.42, 1.6, 0), V(s * 0.52, 0.85, 0.12)]) sk = sk.concat(moved(edges(SOLID.octa(0.08)), j));
  }
  sk = sk.concat(moved(wire(SOLID.ball(0.46, 1)), V(0, 4.45, 0)));
  S.add('core', 'Skeleton', { seg: sk, note: 'the frame that carries the project', ...frameOpts, opacity: 0.5 });
  const c = V(0.1, 3.2, 0.12);
  S.beat(S.core({ geo: SOLID.icosa(0.24), pos: c, width: 2.2, face: 0.35 }), 0.2);
  const lung = () => { const g = SOLID.ball(0.25, 1); g.scale(0.8, 1.5, 0.8); return g; };
  const flat = (r, x, y, z) => { const g = SOLID.ball(r, 1); g.scale(x, y, z); return g; };
  S.organ(0, lung(), V(-0.42, 3.15, 0.02));
  S.organ(1, lung(), V(0.5, 3.1, 0.0));
  S.organ(2, flat(0.24, 1.5, 0.75, 0.9), V(-0.26, 2.48, 0.12));
  S.organ(3, flat(0.2, 0.9, 1.3, 0.8), V(0.33, 2.42, 0.14));
  S.organ(4, new THREE.TorusGeometry(0.2, 0.08, 5, 10), V(0, 2.02, 0.12));
  S.organ(5, SOLID.bipyramid(0.14, 0.22), V(0, 1.62, 0.1));
  S.actor('ai', V(0, 4.45, 0), { scale: 0.85 });
  S.actor('business', hand(-1)); S.actor('user', hand(1));
  PROCESSES.forEach((p, i) => {
    const o = S.organs[p.organ];
    const start = p.by === 'ai' ? [S.actors.ai, V(0, 3.95, -0.1), V(0.03, 3.6, 0)] : (s => [hand(s), elb(s), sh(s)])(p.by === 'user' ? 1 : -1);
    S.process(i, [...start, c, o]);
  });
  S.addon(0, V(1.75, 2.35, -0.5)); S.addon(1, V(-1.6, 2.1, 0.5)); S.addon(2, V(1.5, 1.6, 0.6));
  return S;
}

// 4. Living cell: nucleus, organelles, receptors in the membrane
function cell() {
  const S = new Structure('Cell', 'The core is a nucleus and organs float around it as organelles. Addons are receptors in the membrane, and people work from outside.');
  const c = V(0, 2.35, 0), R = 1.85;
  const g = SOLID.ball(R, 4), p = g.attributes.position;
  const wob = v => 1 + 0.05 * Math.sin(v.x * 2.1 + 1) + 0.045 * Math.sin(v.y * 2.7) + 0.04 * Math.sin(v.z * 3 + v.x);
  for (let i = 0; i < p.count; i++) { const v = V(0, 0, 0).fromBufferAttribute(p, i); v.multiplyScalar(wob(v)); p.setXYZ(i, v.x, v.y * 0.92, v.z); }
  const mem = S.add('core', 'Membrane', { seg: wire(g), pos: c, note: 'the border of the project', ...frameOpts, width: 0.7, opacity: 0.2 });
  S.updates.push(t => mem.group.scale.set(1 + 0.015 * Math.sin(t * 1.3), 1 + 0.015 * Math.sin(t * 1.3 + 2), 1 + 0.015 * Math.sin(t * 1.3 + 4)));
  S.beat(S.core({ geo: SOLID.dodeca(0.55), seg: edges(SOLID.dodeca(0.55)).concat(wire(SOLID.ball(0.3, 1))), pos: c.clone().add(V(-0.1, 0.05, 0)) }), 0.06);
  const o = (x, y, z) => V(x, y, z).add(c);
  // power station with inner folds
  let mito = edges(SOLID.capsule(0.24, 0.5), 12);
  mito = mito.concat(path(Array.from({ length: 13 }, (_, i) => V(i % 2 ? 0.17 : -0.17, -0.32 + i * 0.053, 0))));
  S.organ(0, SOLID.capsule(0.24, 0.5), o(1.05, 0.65, 0.35), { seg: mito, quat: quat(0.3, 0, 0.9) });
  // stack of plates
  let stack = [];
  for (let i = 0; i < 5; i++) stack = stack.concat(moved(circle(1, 26, a => V(Math.cos(a) * (0.36 - Math.abs(i - 2) * 0.05), Math.cos(a) ** 2 * 0.1, Math.sin(a) * 0.2)), V(0, (i - 2) * 0.1, 0)));
  S.organ(1, SOLID.prism(0.34, 0.5, 8), o(0.95, -0.7, 0.4), { seg: stack, quat: quat(0.2, 0.4, -0.3) });
  S.organ(2, new THREE.TorusGeometry(0.25, 0.1, 6, 12), o(-0.9, -0.8, 0.45), { quat: quat(0.6, 0.4, 0) });
  // cluster of bubbles
  let bub = [];
  [[0, 0, 0, 0.19], [0.24, 0.12, 0.05, 0.13], [-0.2, 0.17, 0.05, 0.12], [0.05, -0.24, 0.1, 0.11], [0.02, 0.2, -0.2, 0.12]].forEach(b => { bub = bub.concat(moved(edges(SOLID.icosa(b[3])), V(b[0], b[1], b[2]))); });
  S.organ(3, SOLID.ball(0.3, 0), o(-1.0, 0.7, 0.35), { seg: bub });
  S.organ(4, SOLID.bipyramid(0.2, 0.36, 8), o(0.1, 1.05, -0.5), { quat: quat(0, 0, 0.8) });
  S.organ(5, SOLID.prism(0.17, 0.5, 9), o(0.05, -1.1, -0.35), { quat: quat(0.9, 0, 0.5) });
  S.actor('business', o(-2.35, 0.75, 0.3)); S.actor('user', o(2.35, 0.55, 0.4)); S.actor('ai', o(0.1, 2.25, 0.2));
  PROCESSES.forEach((pr, i) => {
    const a = S.actors[pr.by], q = S.organs[pr.organ], n = S.coreEl.group.position;
    const side = n.clone().lerp(q, 0.4).add(q.clone().sub(n).cross(V(0, 1, 0)).setLength(0.75));
    S.process(i, [a, a.clone().lerp(c, 0.28), side, q], 'dash');
  });
  ADDON_ORGAN.forEach((k, i) => { const d = S.organs[k].clone().sub(c); S.addon(i, d.setLength(2.3).add(c), { geo: SOLID.prism(0.2, 0.22, 5) }); });
  return S;
}

// 5. Tree: grows from a seed; people are the roots
function tree() {
  const S = new Structure('Tree', 'The core is a seed. People feed it through the roots, and organs open as buds on the branches.');
  const r = rng(7), c = V(0, 1.45, 0);
  const sg = SOLID.bipyramid(0.34, 0.5, 8);
  S.beat(S.core({ geo: sg, seg: edges(sg).concat(moved(edges(sg), V(0, 0, 0), 0.55)), pos: c }), 0.08);
  const tips = [[-1.5, 3.5, 0.5], [1.55, 3.45, 0.5], [1.0, 4.3, -0.75], [-0.05, 4.65, 0.45], [-1.0, 4.25, -0.7], [0.1, 3.35, 1.45]].map(p => V(...p));
  const fork = V(0.05, 2.5, 0);
  let br = [];
  const routes = tips.map(t => {
    const m = fork.clone().lerp(t, 0.5).add(V((r() - 0.5) * 0.35, -0.12, (r() - 0.5) * 0.35));
    const pts = curve([c, V(-0.04, 2.0, 0.03), fork, m, t], 40);
    br = br.concat(path(pts));
    for (let k = 22; k < 38; k += 2) { // twigs
      const dir = pts[k].clone().sub(pts[k - 2]).normalize().add(V(r() - 0.5, r() * 0.7, r() - 0.5).multiplyScalar(1.5)).normalize();
      const len = 0.2 + r() * 0.35, e = pts[k].clone().addScaledVector(dir, len), h = pts[k].clone().addScaledVector(dir, len * 0.55);
      br = br.concat(path([pts[k], h, e]), path([h, h.clone().add(V(r() - 0.5, r() * 0.6, r() - 0.5).multiplyScalar(0.45))]));
    }
    return pts;
  });
  for (let i = 0; i < 7; i++) { // trunk fibres
    const a = i / 7 * TAU, f = (h, w) => V(Math.cos(a + h) * w, h, Math.sin(a + h) * w);
    br = br.concat(path(curve([f(1.0, 0.3), f(1.5, 0.4), f(2.0, 0.2), fork], 18)));
  }
  S.add('core', 'Trunk and branches', { seg: br, note: 'grows when the project grows', ...frameOpts, opacity: 0.5 });
  tips.forEach((t, i) => {
    const petals = [];
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; petals.push(...path(curve([V(0, -0.24, 0), V(Math.cos(a) * 0.27, 0.02, Math.sin(a) * 0.27), V(Math.cos(a) * 0.1, 0.34, Math.sin(a) * 0.1)], 9))); }
    S.organ(i, SOLID.ball(0.17, 1), t, { seg: petals.concat(edges(SOLID.icosa(0.13))), quat: aim(t.clone().sub(fork)) });
  });
  const root = { business: V(-1.75, 0.34, 0.7), user: V(1.75, 0.34, 0.7), ai: V(0, 0.34, -1.7) };
  let rt = [];
  for (const k in root) {
    S.actor(k, root[k]);
    for (let j = 0; j < 4; j++) { const e = root[k].clone().multiplyScalar(0.6 + r() * 0.5).add(V((r() - 0.5) * 1.1, 0, (r() - 0.5) * 1.1)); e.y = 0.02; rt = rt.concat(path(curve([V(0, 1.0, 0), e.clone().multiplyScalar(0.4).setY(0.55), e], 14))); }
  }
  S.add('core', 'Roots', { seg: rt, note: 'bring input from people', ...frameOpts });
  PROCESSES.forEach((p, i) => {
    const a = S.actors[p.by];
    S.process(i, [a, a.clone().multiplyScalar(0.45).setY(0.6), V(0, 1.0, 0), c, ...[10, 18, 26, 34].map(k => routes[p.organ][k]), tips[p.organ]]);
  });
  S.addon(0, V(2.35, 2.55, 0.8)); S.addon(1, V(2.1, 4.75, -1.0)); S.addon(2, V(-0.9, 5.25, 0.8));
  return S;
}

// 6. Brain: two hemispheres of nodes; processes jump from node to node
function brain() {
  const S = new Structure('Brain', 'The core is a network in two halves. Organs are dense hubs, and each process finds the shortest route from node to node.');
  const r = rng(21), c = V(0, 2.5, 0), nodes = [];
  while (nodes.length < 190) {
    const p = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    if (p.length() > 1 || p.length() < 0.35) continue;
    p.setLength(0.55 + 0.45 * Math.sqrt(p.length())); // more nodes near the surface
    const q = V(p.x * 1.35, p.y * 1.15, p.z * 1.65);
    q.x += Math.sign(q.x) * 0.14; if (q.y < -0.6) q.y = -0.6 + (q.y + 0.6) * 0.45;
    if (nodes.every(n => n.distanceTo(q) > 0.24)) nodes.push(q); else if (r() < 0.004) nodes.push(q);
  }
  const link = nodes.map(() => new Set());
  nodes.forEach((n, i) => nodes.map((m, j) => [n.distanceTo(m), j]).filter(x => x[1] !== i && Math.sign(nodes[x[1]].x) === Math.sign(n.x)).sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(x => { link[i].add(x[1]); link[x[1]].add(i); }));
  // bridge between the halves, and one connected network
  const near = (p, ok = () => true) => nodes.reduce((b, n, i) => ok(n) && (b < 0 || n.distanceTo(p) < nodes[b].distanceTo(p)) ? i : b, -1);
  [-0.8, -0.3, 0.2, 0.7].forEach(z => { const a = near(V(-0.3, 0.1, z), n => n.x < 0), b = near(V(0.3, 0.1, z), n => n.x > 0); link[a].add(b); link[b].add(a); });
  const reach = s => { const seen = new Set([s]), q = [s]; while (q.length) for (const j of link[q.pop()]) if (!seen.has(j)) { seen.add(j); q.push(j); } return seen; };
  for (let g = reach(0); g.size < nodes.length; g = reach(0)) {
    let best = [1e9];
    nodes.forEach((n, i) => { if (!g.has(i)) g.forEach(j => { const d = n.distanceTo(nodes[j]); if (d < best[0]) best = [d, i, j]; }); });
    link[best[1]].add(best[2]); link[best[2]].add(best[1]);
  }
  let net = [];
  link.forEach((s, i) => s.forEach(j => { if (j > i) net = net.concat(path([nodes[i], nodes[j]])); }));
  nodes.forEach(n => { net = net.concat(moved(edges(SOLID.octa(0.026)), n)); });
  S.core({ seg: net, pos: c, ...frameOpts, frame: true, opacity: 0.42, hit: new THREE.SphereGeometry(0.5, 12, 8) });
  const hubs = [[-0.9, 0.75, 0.9], [1.0, 0.7, 0.85], [1.15, -0.15, -0.5], [0.75, 0.8, -1.0], [-0.95, 0.65, -0.85], [-1.15, -0.2, 0.15]].map((p, i) => near(V(...p), n => Math.sign(n.x) === Math.sign(p[0])));
  hubs.forEach((h, i) => {
    const g = SOLID.ball(0.2, 1);
    let s = wire(g);
    link[h].forEach(j => { s = s.concat(path([V(0, 0, 0), nodes[j].clone().sub(nodes[h])])); });
    S.organ(i, g, nodes[h].clone().add(c), { seg: s });
  });
  S.actor('business', c.clone().add(V(-2.2, -0.9, 1.3))); S.actor('user', c.clone().add(V(2.2, -0.9, 1.3))); S.actor('ai', c.clone().add(V(0, 1.95, 0)));
  const route = (a, b) => {
    const dist = nodes.map(() => 1e9), prev = {}, todo = new Set(nodes.keys()); dist[a] = 0;
    while (todo.size) { let u = -1; todo.forEach(i => { if (u < 0 || dist[i] < dist[u]) u = i; }); todo.delete(u); if (u === b) break; link[u].forEach(v => { const d = dist[u] + nodes[u].distanceTo(nodes[v]); if (d < dist[v]) { dist[v] = d; prev[v] = u; } }); }
    const out = [b]; while (out[0] !== a) out.unshift(prev[out[0]]); return out.map(i => nodes[i].clone().add(c));
  };
  PROCESSES.forEach((p, i) => { const a = S.actors[p.by]; S.process(i, [a, ...route(near(a.clone().sub(c)), hubs[p.organ])], 'line', false); });
  ADDON_ORGAN.forEach((k, i) => { const d = S.organs[k].clone().sub(c); S.addon(i, d.clone().setLength(d.length() + 1.0).add(c)); });
  return S;
}

// 7. Helix: business and user are the two strands, AI climbs between them
function helix() {
  const S = new Structure('Helix', 'Business and user are two strands of one DNA. Every rung is a step they share, and organs grow on the rungs.');
  const H = 4.5, y0 = 0.35, turns = 1.6, R = 0.95;
  const at = (s, u, rad = R) => V(Math.cos(u * turns * TAU + s * Math.PI) * rad, y0 + u * H, Math.sin(u * turns * TAU + s * Math.PI) * rad);
  let st = [];
  for (const s of [0, 1]) for (const d of [-0.05, 0.05]) st = st.concat(path(Array.from({ length: 120 }, (_, i) => at(s, i / 119, R + d).add(V(0, d, 0)))));
  for (let i = 1; i < 26; i++) { const u = i / 26; if (Math.abs(u - 0.5) > 0.09) st = st.concat(path([at(0, u), at(1, u)])); }
  S.add('core', 'Two strands', { seg: st, note: 'business on one side, user on the other', ...frameOpts, opacity: 0.55 });
  const c = V(0, y0 + H / 2, 0);
  S.beat(S.core({ geo: SOLID.icosa(0.42), seg: edges(SOLID.icosa(0.42)).concat(edges(SOLID.dodeca(0.26))), pos: c }), 0.1);
  const us = [0.12, 0.245, 0.37, 0.63, 0.755, 0.88], sh = [SOLID.truncOcta(0.24), SOLID.cube(0.24), SOLID.dodeca(0.23), SOLID.cubocta(0.24), SOLID.icosa(0.23), SOLID.rhombic(0.25)];
  const order = [0, 4, 2, 3, 1, 5]; // organ on each rung, bottom to top
  order.forEach((o, k) => S.organ(o, sh[k], V(0, y0 + us[k] * H, 0), { quat: quat(0, us[k] * 6, 0) }));
  S.actor('business', at(0, 0)); S.actor('user', at(1, 1)); S.actor('ai', V(0, y0 + H + 0.55, 0));
  PROCESSES.forEach((p, i) => {
    const u = us[order.indexOf(p.organ)], o = S.organs[p.organ];
    let pts;
    if (p.by === 'ai') { pts = [S.actors.ai]; for (let k = 1; k <= 14; k++) { const v = 1 + (u - 1) * k / 14; pts.push(V(Math.cos(v * 14) * 0.5, y0 + v * H, Math.sin(v * 14) * 0.5)); } pts.push(o); }
    else { const s = p.by === 'business' ? 0 : 1, from = s; pts = Array.from({ length: 15 }, (_, k) => at(s, from + (u - from) * k / 14)); pts.push(o); }
    S.process(i, pts);
  });
  S.addon(0, V(1.9, 3.75, 0.9)); S.addon(1, V(-1.9, 1.7, 0.9)); S.addon(2, V(-1.8, 3.6, -0.9));
  return S;
}

// 8. Crystal: solids packed face to face on the Flower of Life lattice
function crystal() {
  const S = new Structure('Crystal', 'Solids packed face to face on the Flower of Life lattice. Empty slots stay visible, so you can see where the project can grow.');
  const c = V(0, 2.45, 0), a = 0.62; // a = half the cube cell; neighbours sit at (a, a, 0) and so on
  const turn = quat(0.6155, 0.7854, 0); // stand it on a corner
  const L = (x, y, z) => V(x, y, z).multiplyScalar(a).applyQuaternion(turn).add(c);
  const geo = k => { const g = SOLID.rhombic(a * k); g.applyQuaternion(turn); return g; };
  const dirs = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (Math.abs(x) + Math.abs(y) + Math.abs(z) === 2) dirs.push([x, y, z]);
  S.beat(S.core({ geo: geo(0.92), seg: edges(geo(0.92)).concat(edges(geo(0.5))), pos: c, width: 2.2, face: 0.16 }), 0.04);
  const used = [[1, 1, 0], [-1, 0, 1], [0, -1, -1], [-1, -1, 0], [1, 0, -1], [0, 1, 1]];
  used.forEach((d, i) => S.organ(i, geo(0.92), L(...d)));
  let free = [];
  dirs.filter(d => !used.some(u => u.join() === d.join())).forEach(d => { free = free.concat(moved(edges(geo(0.92)), L(...d))); });
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) {
    const n = Math.hypot(x, y, z); if ((x + y + z) % 2 === 0 && n > 1.5 && n < 3.3) free = free.concat(moved(edges(SOLID.octa(0.028)), L(x, y, z)));
  }
  S.add('core', 'Free slots', { seg: free, note: 'places where a new organ can grow', ...frameOpts, opacity: 0.24 });
  let fl = []; // Flower of Life on the floor
  const fr = 0.62;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i + j) <= 2) fl = fl.concat(moved(circle(fr, 48), V((i + j / 2) * fr, 0.01, j * fr * 0.866)));
  S.add('core', 'Flower of Life', { seg: fl, note: 'the base grid of the lattice', ...frameOpts, opacity: 0.3 });
  S.actor('business', L(-1, 3, 0)); S.actor('user', L(3, -1, 0)); S.actor('ai', L(-1, 0, 3));
  PROCESSES.forEach((p, i) => {
    const s = S.actors[p.by], o = S.organs[p.organ], out = o.clone().sub(c).multiplyScalar(1.9).add(c);
    S.process(i, [s, s.clone().sub(c).normalize().add(o.clone().sub(c).normalize()).setLength(1.95).add(c), out, o], 'double', false);
  });
  used.slice(1, 4).forEach((d, i) => { const p = L(d[0] * 2.7, d[1] * 2.7, d[2] * 2.7); if (p.y < 0.4) p.y = 0.4; S.addon(i, p); });
  return S;
}

// 9. Gyroscope: nested Platonic solids, one ring per actor, organs where the rings cross
function gyroscope() {
  const S = new Structure('Gyroscope', 'The core is five nested solids. Business, user and AI each own a ring, and an organ sits wherever two rings cross.');
  const c = V(0, 2.45, 0), R = 1.55, tilt = quat(0.42, 0.3, 0.3), w = v => v.clone().applyQuaternion(tilt).add(c);
  let seg = [];
  [['octa', 0.22], ['icosa', 0.38], ['dodeca', 0.55], ['tetra', 0.8], ['cube', 0.86]].forEach(([k, r]) => { seg = seg.concat(edges(SOLID[k](r))); });
  const core = S.core({ seg, pos: c, width: 1.3, hit: new THREE.SphereGeometry(0.75, 12, 8) });
  S.beat(core, 0.05);
  S.updates.push(t => core.group.rotation.set(t * 0.12, t * 0.17, 0));
  const plane = { business: a => V(Math.cos(a), Math.sin(a), 0), user: a => V(Math.cos(a), 0, Math.sin(a)), ai: a => V(0, Math.cos(a), Math.sin(a)) };
  const label = { business: 'Business ring', user: 'User ring', ai: 'AI ring' };
  for (const k in plane) {
    let s = [];
    for (const rr of [R - 0.05, R + 0.05]) s = s.concat(circle(rr, 100, a => w(plane[k](a).multiplyScalar(rr))));
    for (let i = 0; i < 60; i++) { const d = plane[k](i / 60 * TAU); s = s.concat(path([w(d.clone().multiplyScalar(R - 0.05)), w(d.clone().multiplyScalar(R + (i % 5 ? -0.01 : 0.05)))])); }
    S.add(k, label[k], { seg: s, note: 'the area this side is responsible for', ...frameOpts, opacity: 0.5 });
  }
  const ax = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1), V(0, -1, 0), V(-1, 0, 0), V(0, 0, -1)];
  const sh = [SOLID.truncOcta(0.27), SOLID.dodeca(0.26), SOLID.icosa(0.26), SOLID.cubocta(0.27), SOLID.rhombic(0.28), SOLID.prism(0.23, 0.36)];
  // organ -> crossing point
  const map = [ax[0], ax[2], ax[1], ax[5], ax[4], ax[3]];
  map.forEach((d, i) => S.organ(i, sh[i], w(d.clone().multiplyScalar(R))));
  const ang = { business: Math.PI / 4 * 3, user: Math.PI / 4, ai: Math.PI / 4 * 7 };
  for (const k in ang) S.actor(k, w(plane[k](ang[k]).multiplyScalar(R)));
  PROCESSES.forEach((p, i) => {
    const o = map[p.organ], P = plane[p.by], pts = [];
    let best = [1e9]; for (let k = 0; k < 360; k++) { const a = k / 360 * TAU, d = P(a).distanceTo(o); if (d < best[0]) best = [d, a]; }
    let da = best[1] - ang[p.by]; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (best[0] < 0.1) for (let k = 0; k <= 12; k++) pts.push(w(P(ang[p.by] + da * k / 12).multiplyScalar(R)));
    else { const n = P(ang[p.by]); for (let k = 0; k <= 8; k++) pts.push(w(n.clone().lerp(o, k / 8).setLength(R * (1 - 0.35 * Math.sin(k / 8 * Math.PI))))); } // organ off this ring: jump across
    S.process(i, pts);
  });
  let orb = circle(2.2, 110, a => w(V(Math.cos(a) * 2.25, Math.sin(a) * 0.8, Math.sin(a) * 2.1)));
  S.add('addon', 'Outer orbit', { seg: orb, note: 'keeps third-party services outside the body', ...frameOpts });
  [0.9, 2.2, 5.0].forEach((a, i) => S.addon(i, w(V(Math.cos(a) * 2.25, Math.sin(a) * 0.8, Math.sin(a) * 2.1))));
  return S;
}

export const BUILDERS = [saturn, heart, body, cell, tree, brain, helix, crystal, gyroscope];
