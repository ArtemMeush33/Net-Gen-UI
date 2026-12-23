// The nine experiments. Same content in each (see kit.js); only the arrangement changes.
// Objects are always spheres. Lines, rings and circles show connections. y = 0 is the floor.
import * as THREE from 'three';
import { Structure, PROCESSES, V, TAU, CONFIG, rng, path, circle, curve, moved, fib, globe } from './kit.js';

const quat = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const frame = { width: CONFIG.width.frame, opacity: CONFIG.frameOpacity, frame: true };

// 1. Organs on the surface of the core, people on a flat belt
function e1() {
  const S = new Structure('Organs sit on the core. People live on a belt around it, and processes travel along the belt before they land.');
  const c = V(0, 2.4, 0), q = quat(0.3, 0, -0.32), R = 1.0;
  S.beat(S.core(R, c), 0.025);
  for (let i = 0; i < 6; i++) S.organ(i, 0.26, fib(i, 6).multiplyScalar(R + 0.26).add(c));
  const on = (r, a) => V(Math.cos(a) * r, 0, Math.sin(a) * r).applyQuaternion(q).add(c);
  let belt = [];
  [1.66, 1.86, 2.06, 2.26].forEach(r => { belt = belt.concat(circle(r, 110, a => on(r, a))); });
  S.add('process', 'Process belt', { seg: belt, note: 'the lane every process travels on', ...frame, opacity: 0.5 });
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
  [[2.1, 1.5, 1.0], [-2.0, 1.6, -0.9], [0.5, -1.75, 1.7]].forEach((p, i) => S.addon(i, V(...p).add(c)));
  return S;
}

// 2. Everything flows through the centre
function e2() {
  const S = new Structure('Every process passes through the core first and then goes out to its organ. People stand together above it.');
  const c = V(0, 2.35, 0);
  S.beat(S.core(0.62, c), 0.08);
  [[-1.75, 1.0, 0.5], [1.75, 0.9, 0.6], [1.6, -0.95, -0.4], [0.25, -1.75, 0.5], [-1.5, -1.0, 0.7], [-0.4, 0.5, -1.8]].forEach((p, i) => S.organ(i, 0.32, V(...p).add(c)));
  S.actor('business', c.clone().add(V(-0.95, 2.0, 0))); S.actor('ai', c.clone().add(V(0, 2.3, -0.3))); S.actor('user', c.clone().add(V(0.95, 2.0, 0)));
  const top = c.clone().add(V(0, 0.62, 0));
  PROCESSES.forEach((p, i) => {
    const a = S.actors[p.by], o = S.organs[p.organ], d = o.clone().sub(c);
    S.process(i, [a, a.clone().lerp(top, 0.45).add(V(0, 0.25, 0.1 * (i % 2))), top, c, d.multiplyScalar(0.55).add(c).add(V(0, 0.22, 0)), o], 'rings');
  });
  [[2.55, 1.9, 0.5], [2.5, -1.5, -0.7], [1.2, -2.0, 1.3]].forEach((p, i) => S.addon(i, V(...p).add(c)));
  return S;
}

// 3. A vertical axis with levels
function e3() {
  const S = new Structure('Organs sit in pairs on levels along one vertical axis. Business and user work from the two sides, AI from the top.');
  const levels = [[3.25, 0.62], [2.4, 0.62], [1.55, 0.62]], c = V(0, 3.25, 0);
  let ax = path([V(0, 0.7, 0), V(0, 4.6, 0)]);
  levels.forEach(([y, r]) => { ax = ax.concat(moved(circle(r + 0.1, 60), V(0, y, 0)), moved(circle(r + 0.45, 60), V(0, y, 0))); });
  S.add('core', 'Axis and levels', { seg: ax, note: 'carries the project from top to bottom', ...frame, opacity: 0.45 });
  S.beat(S.core(0.36, c), 0.1);
  levels.forEach(([y, r], k) => [1, -1].forEach((s, j) => { const a = k * 0.9; S.organ(k * 2 + j, 0.25, V(Math.cos(a) * s * (r + 0.1), y, Math.sin(a) * s * (r + 0.1))); }));
  S.actor('ai', V(0, 4.6, 0)); S.actor('business', V(-2.1, 3.0, 0.5)); S.actor('user', V(2.1, 3.0, 0.5));
  PROCESSES.forEach((p, i) => {
    const a = S.actors[p.by], o = S.organs[p.organ];
    S.process(i, p.by === 'ai' ? [a, V(0, 3.9, 0), c, o] : [a, V(a.x * 0.6, 3.75, 0.3), c, o]);
  });
  S.addon(0, V(-2.0, 1.9, -0.8)); S.addon(1, V(1.9, 2.0, 1.2)); S.addon(2, V(-1.7, 1.2, 1.1));
  return S;
}

// 4. A sphere with everything inside
function e4() {
  const S = new Structure('The project is one large sphere with the core and organs inside. People and addons connect through its border from outside.');
  const c = V(0, 2.35, 0), R = 1.85;
  const border = S.add('core', 'Border', { seg: globe(R, 7, 10), pos: c, note: 'separates the project from the outside', ...frame, width: 0.8, opacity: 0.22 });
  S.updates.push(t => border.group.scale.setScalar(1 + 0.012 * Math.sin(t * 1.3)));
  S.beat(S.core(0.5, c), 0.06);
  [[1.05, 0.65, 0.35], [0.95, -0.7, 0.4], [-0.9, -0.8, 0.45], [-1.0, 0.7, 0.35], [0.1, 1.05, -0.5], [0.05, -1.1, -0.35]].forEach((p, i) => S.organ(i, 0.28, V(...p).add(c)));
  S.actor('business', c.clone().add(V(-2.3, 0.6, 0.3))); S.actor('user', c.clone().add(V(2.3, 0.4, 0.4))); S.actor('ai', c.clone().add(V(0.1, 2.25, 0.2)));
  PROCESSES.forEach((pr, i) => {
    const a = S.actors[pr.by], q = S.organs[pr.organ];
    S.process(i, [a, a.clone().lerp(c, 0.28), a.clone().lerp(q, 0.7).add(V(0, 0.2, 0.1)), q], 'dash');
  });
  [1, 2, 3].forEach((k, i) => S.addon(i, S.organs[k].clone().sub(c).setLength(2.35).add(c)));
  return S;
}

// 5. Branches
function e5() {
  const S = new Structure('Processes start with people at the bottom, meet in the core, and split into branches. Each organ ends a branch.');
  const c = V(0, 1.45, 0), fork = V(0.05, 2.5, 0), r = rng(7);
  S.beat(S.core(0.42, c), 0.07);
  const tips = [[-1.5, 3.5, 0.5], [1.55, 3.45, 0.5], [1.0, 4.2, -0.75], [-0.05, 4.5, 0.45], [-1.0, 4.15, -0.7], [0.1, 3.3, 1.45]].map(p => V(...p));
  let br = [];
  const routes = tips.map((t, i) => {
    const pts = curve([c, V(-0.04, 2.0, 0.03), fork, fork.clone().lerp(t, 0.5).add(V((r() - 0.5) * 0.35, -0.12, (r() - 0.5) * 0.35)), t], 40);
    br = br.concat(path(pts)); S.organ(i, 0.25, t);
    return pts;
  });
  S.add('core', 'Branches', { seg: br, note: 'a new branch grows with every new organ', ...frame, opacity: 0.5 });
  S.actor('business', V(-1.75, 0.36, 0.7)); S.actor('user', V(1.75, 0.36, 0.7)); S.actor('ai', V(0, 0.36, -1.7));
  PROCESSES.forEach((p, i) => {
    const a = S.actors[p.by];
    S.process(i, [a, a.clone().multiplyScalar(0.45).setY(0.6), V(0, 1.0, 0), c, ...[10, 18, 26, 34].map(k => routes[p.organ][k]), tips[p.organ]]);
  });
  S.addon(0, V(2.35, 2.55, 0.8)); S.addon(1, V(2.0, 4.6, -1.0)); S.addon(2, V(-0.9, 4.95, 0.8));
  return S;
}

// 6. Network
function e6() {
  const S = new Structure('A network of points surrounds the core. Organs are the main points, and each process takes the shortest route between points.');
  const r = rng(21), c = V(0, 2.4, 0), nodes = [];
  for (let i = 0; i < 90; i++) nodes.push(fib(i, 90).multiplyScalar(1.5 + (r() - 0.5) * 0.35));
  const link = nodes.map(() => new Set());
  nodes.forEach((n, i) => nodes.map((m, j) => [n.distanceTo(m), j]).filter(x => x[1] !== i).sort((a, b) => a[0] - b[0]).slice(0, 4).forEach(x => { link[i].add(x[1]); link[x[1]].add(i); }));
  let net = [];
  link.forEach((s, i) => s.forEach(j => { if (j > i) net = net.concat(path([nodes[i], nodes[j]])); }));
  nodes.forEach(n => { net = net.concat(moved(globe(0.03, 1, 1), n)); });
  S.add('core', 'Network', { seg: net, pos: c, note: 'all possible connections', ...frame, opacity: 0.4 });
  S.beat(S.core(0.48, c), 0.06);
  const near = p => nodes.reduce((b, n, i) => n.distanceTo(p) < nodes[b].distanceTo(p) ? i : b, 0);
  const hubs = [[-1, 0.6, 1], [1, 0.6, 0.9], [1.2, -0.4, -0.6], [0.6, 0.9, -1.1], [-1, 0.7, -0.9], [-1.1, -0.7, 0.4]].map(p => near(V(...p).setLength(1.5)));
  hubs.forEach((h, i) => S.organ(i, 0.26, nodes[h].clone().add(c)));
  S.actor('business', c.clone().add(V(-2.1, -0.9, 1.3))); S.actor('user', c.clone().add(V(2.1, -0.9, 1.3))); S.actor('ai', c.clone().add(V(0, 2.2, 0)));
  const route = (a, b) => {
    const dist = nodes.map(() => 1e9), prev = {}, todo = new Set(nodes.keys()); dist[a] = 0;
    while (todo.size) { let u = -1; todo.forEach(i => { if (u < 0 || dist[i] < dist[u]) u = i; }); todo.delete(u); if (u === b) break; link[u].forEach(v => { const d = dist[u] + nodes[u].distanceTo(nodes[v]); if (d < dist[v]) { dist[v] = d; prev[v] = u; } }); }
    const out = [b]; while (out[0] !== a) out.unshift(prev[out[0]]); return out.map(i => nodes[i].clone().add(c));
  };
  PROCESSES.forEach((p, i) => { const a = S.actors[p.by]; S.process(i, [a, ...route(near(a.clone().sub(c)), hubs[p.organ])], 'line', false); });
  [1, 2, 3].forEach((k, i) => S.addon(i, S.organs[k].clone().sub(c).setLength(2.4).add(c)));
  return S;
}

// 7. Two spirals
function e7() {
  const S = new Structure('Business and user are two spirals around one line of organs. Every step between them is shared work.');
  const H = 4.3, y0 = 0.4, R = 0.95, at = (s, u) => V(Math.cos(u * 1.6 * TAU + s * Math.PI) * R, y0 + u * H, Math.sin(u * 1.6 * TAU + s * Math.PI) * R);
  let st = [];
  for (const s of [0, 1]) st = st.concat(path(Array.from({ length: 120 }, (_, i) => at(s, i / 119))));
  for (let i = 1; i < 26; i++) { const u = i / 26; if (Math.abs(u - 0.5) > 0.09) st = st.concat(path([at(0, u), at(1, u)])); }
  S.add('core', 'Two spirals', { seg: st, note: 'business on one side, user on the other', ...frame, opacity: 0.5 });
  S.beat(S.core(0.4, V(0, y0 + H / 2, 0)), 0.07);
  const us = [0.1, 0.235, 0.365, 0.635, 0.765, 0.9], order = [0, 4, 2, 3, 1, 5];
  order.forEach((o, k) => S.organ(o, 0.23, V(0, y0 + us[k] * H, 0)));
  S.actor('business', at(0, 0)); S.actor('user', at(1, 1)); S.actor('ai', V(0, y0 + H + 0.5, 0));
  PROCESSES.forEach((p, i) => {
    const u = us[order.indexOf(p.organ)], o = S.organs[p.organ];
    let pts;
    if (p.by === 'ai') { pts = [S.actors.ai]; for (let k = 1; k <= 14; k++) { const v = 1 + (u - 1) * k / 14; pts.push(V(Math.cos(v * 14) * 0.5, y0 + v * H, Math.sin(v * 14) * 0.5)); } pts.push(o); }
    else { const s = p.by === 'business' ? 0 : 1; pts = Array.from({ length: 15 }, (_, k) => at(s, s + (u - s) * k / 14)); pts.push(o); }
    S.process(i, pts);
  });
  S.addon(0, V(1.9, 3.75, 0.9)); S.addon(1, V(-1.9, 1.7, 0.9)); S.addon(2, V(-1.8, 3.4, -0.9));
  return S;
}

// 8. Packed spheres
function e8() {
  const S = new Structure('Spheres are packed so that neighbours touch. Faint spheres are free places where the project can grow.');
  const c = V(0, 2.45, 0), a = 0.62, r = a * 0.68, turn = quat(0.6155, 0.7854, 0);
  const L = (x, y, z) => V(x, y, z).multiplyScalar(a).applyQuaternion(turn).add(c);
  const dirs = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (Math.abs(x) + Math.abs(y) + Math.abs(z) === 2) dirs.push([x, y, z]);
  S.beat(S.core(r, c), 0.03);
  const used = [[1, 1, 0], [-1, 0, 1], [0, -1, -1], [-1, -1, 0], [1, 0, -1], [0, 1, 1]];
  used.forEach((d, i) => S.organ(i, r, L(...d)));
  let free = [];
  dirs.filter(d => !used.some(u => u.join() === d.join())).forEach(d => { free = free.concat(moved(globe(r, 1, 2), L(...d))); });
  S.add('core', 'Free places', { seg: free, note: 'where a new organ can grow', ...frame, opacity: 0.3 });
  let fl = []; const fr = 0.62; // the same packing seen from above, drawn on the floor
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i + j) <= 2) fl = fl.concat(moved(circle(fr, 48), V((i + j / 2) * fr, 0.01, j * fr * 0.866)));
  S.add('core', 'Base grid', { seg: fl, note: 'the pattern the spheres are packed on', ...frame });
  S.actor('business', L(-1, 3, 0)); S.actor('user', L(3, -1, 0)); S.actor('ai', L(-1, 0, 3));
  PROCESSES.forEach((p, i) => {
    const s = S.actors[p.by], o = S.organs[p.organ], u = o.clone().sub(c).normalize();
    S.process(i, [s, s.clone().sub(c).normalize().add(u).setLength(1.95).add(c), u.multiplyScalar(1.65).add(c), o], 'double', false);
  });
  used.slice(1, 4).forEach((d, i) => { const p = L(d[0] * 2.7, d[1] * 2.7, d[2] * 2.7); if (p.y < 0.4) p.y = 0.4; S.addon(i, p); });
  return S;
}

// 9. Three rings
function e9() {
  const S = new Structure('Business, user and AI each own one ring around the core. An organ sits wherever two rings cross.');
  const c = V(0, 2.45, 0), R = 1.55, tilt = quat(0.42, 0.3, 0.3), w = v => v.clone().applyQuaternion(tilt).add(c);
  S.beat(S.core(0.68, c), 0.04);
  const plane = { business: a => V(Math.cos(a), Math.sin(a), 0), user: a => V(Math.cos(a), 0, Math.sin(a)), ai: a => V(0, Math.cos(a), Math.sin(a)) };
  const label = { business: 'Business ring', user: 'User ring', ai: 'AI ring' };
  for (const k in plane) S.add(k, label[k], { seg: [R - 0.05, R + 0.05].flatMap(rr => circle(rr, 100, a => w(plane[k](a).multiplyScalar(rr)))), note: 'the area this side is responsible for', ...frame, opacity: 0.55 });
  const map = [V(1, 0, 0), V(0, 0, 1), V(0, 1, 0), V(0, 0, -1), V(-1, 0, 0), V(0, -1, 0)]; // organ -> crossing point
  map.forEach((d, i) => S.organ(i, 0.27, w(d.clone().multiplyScalar(R))));
  const ang = { business: TAU * 3 / 8, user: TAU / 8, ai: TAU * 7 / 8 };
  for (const k in ang) S.actor(k, w(plane[k](ang[k]).multiplyScalar(R)));
  PROCESSES.forEach((p, i) => {
    const o = map[p.organ], P = plane[p.by], pts = [];
    let best = [1e9]; for (let k = 0; k < 360; k++) { const a = k / 360 * TAU, d = P(a).distanceTo(o); if (d < best[0]) best = [d, a]; }
    let da = best[1] - ang[p.by]; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (best[0] < 0.1) for (let k = 0; k <= 12; k++) pts.push(w(P(ang[p.by] + da * k / 12).multiplyScalar(R)));
    else { const n = P(ang[p.by]); for (let k = 0; k <= 8; k++) pts.push(w(n.clone().lerp(o, k / 8).setLength(R * (1 - 0.3 * Math.sin(k / 8 * Math.PI))))); }
    S.process(i, pts);
  });
  const orb = a => w(V(Math.cos(a) * 2.25, Math.sin(a) * 0.8, Math.sin(a) * 2.1));
  S.add('addon', 'Outer orbit', { seg: circle(1, 110, orb), note: 'keeps third-party services outside', ...frame });
  [0.9, 2.2, 5.0].forEach((a, i) => S.addon(i, orb(a)));
  return S;
}

export const BUILDERS = [e1, e2, e3, e4, e5, e6, e7, e8, e9];
