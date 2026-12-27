// Geometry of one typical cathedral. The front looks towards +z, y is up, the floor is y = 0. Lines only.
// Returns { id: { lines: [points...], areas: [{ pts: [[x, z]...], y }], at: point for the label } }
import * as THREE from 'three';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const M = { // main sizes
  nave: 2.5, aisle: 4.9, arm: 9, front: 14, tower: 11,
  rows: [11, 8, 5, 2], choir: [-3, -6, -9], apse: -9,
  arcade: [2.5, 4.4], triforium: [4.9, 6.1], clerestory: [6.4, 9.5], spring: 6.9, vault: 9.9, eaves: 10, ridge: 12.8,
  pier: 7.4, pierTop: 6.6, towerTop: 14.2, ground: -0.6,
};

export function arch(a, b, rise = a.distanceTo(b) * 0.866, n = 9) {
  return Array.from({ length: n * 2 + 1 }, (_, i) => {
    const t = Math.PI / 3 * (i <= n ? i / n : 2 - i / n), x = 1 - Math.cos(t);
    return a.clone().lerp(b, i <= n ? x : 1 - x).setY(a.y + rise * Math.sin(t) / Math.sin(Math.PI / 3));
  });
}
// Pointed opening. u = direction of its width (unit vector)
export function opening(base, u, w, h) {
  const l = base.clone().addScaledVector(u, -w / 2), r = base.clone().addScaledVector(u, w / 2), y = base.y + h - w * 0.866;
  return [l, ...arch(l.clone().setY(y), r.clone().setY(y)), r, l];
}
export const X = V(1, 0, 0), Z = V(0, 0, 1);
const box = (x0, x1, z0, z1, y0, y1) => { const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; return [y0, y1].map(y => [...c, c[0]].map(([x, z]) => V(x, y, z))).concat(c.map(([x, z]) => [V(x, y0, z), V(x, y1, z)])); };
const pyramid = (x, z, r, y0, y1) => { const c = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => V(x + a, y0, z + b)); return [[...c, c[0]], ...c.map(p => [p, V(x, y1, z)])]; };
export const ring = (c, r, u, v, n = 48) => Array.from({ length: n + 1 }, (_, i) => c.clone().addScaledVector(u, Math.cos(i / n * Math.PI * 2) * r).addScaledVector(v, Math.sin(i / n * Math.PI * 2) * r));
export const round = (r, deg, y = 0) => V(Math.cos(deg * Math.PI / 180) * r, y, M.apse - Math.sin(deg * Math.PI / 180) * r); // around the apse

export const half = (r, k = 24) => Array.from({ length: k + 1 }, (_, i) => { const p = round(r, i / k * 180); return [p.x, p.z]; }); // half circle around the apse

// ADVANCED: every part
export function buildModel() {
  const E = {};
  const el = id => (E[id] ||= { lines: [], areas: [], at: null });
  const add = (id, ...lines) => el(id).lines.push(...lines);
  const area = (id, ...pts) => { el(id).areas.push({ pts, y: 0 }); add(id, [...pts, pts[0]].map(([x, z]) => V(x, 0, z))); };
  const at = (id, x, y, z) => { el(id).at = V(x, y, z); };
  const both = f => [-1, 1].forEach(f);
  const { nave: n, aisle: a, arm, front: F } = M, spans = [[11, 8], [8, 5], [5, 2], [-3, -6], [-6, -9]];

  // Spaces, drawn on the floor
  area('nave', [-n, F], [n, F], [n, 2], [-n, 2]); at('nave', 0, 0, 6.5);
  both(s => area('aisle', [s * n, M.tower], [s * a, M.tower], [s * a, 2], [s * n, 2])); at('aisle', 3.7, 0, 9.3);
  both(s => area('transept', [s * n, 2], [s * arm, 2], [s * arm, -3], [s * n, -3])); at('transept', 7.2, 0, -0.5);
  area('crossing', [-n, 2], [n, 2], [n, -3], [-n, -3]); at('crossing', 0, 0, -0.5);
  area('choir', [-n, -3], [n, -3], [n, -9], [-n, -9]); at('choir', 1.2, 0, -5);
  area('apse', ...half(n)); at('apse', 0, 0, -10.8);
  area('ambulatory', [a, -3], ...half(a), [-a, -3], [-n, -3], ...half(n).reverse(), [n, -3]); at('ambulatory', -3.7, 0, -7.5);
  for (const d of [36, 90, 144]) {
    const c = round(a, d), pts = Array.from({ length: 13 }, (_, i) => { const t = (d - 90 + i * 15) * Math.PI / 180; return [c.x + Math.cos(t) * 1.3, c.z - Math.sin(t) * 1.3]; });
    area('chapel', ...pts); add('chapel', pts.map(([x, z]) => V(x, 3.4, z)), ...[0, 6, 12].map(i => [V(pts[i][0], 0, pts[i][1]), V(pts[i][0], 3.4, pts[i][1]), V(c.x, 4.6, c.z)]));
  }
  at('chapel', 0, 3.4, -15.2);
  add('altar', ...box(-0.8, 0.8, -8.3, -7.6, 0, 0.9)); at('altar', 0, 0.9, -8);

  // Columns: two rows, then around the apse
  const pts = [...M.rows, ...M.choir].flatMap(z => [V(n, 0, z), V(-n, 0, z)]).concat([36, 72, 108, 144].map(d => round(n, d)));
  pts.forEach(q => { add('column', ...box(q.x - 0.17, q.x + 0.17, q.z - 0.17, q.z + 0.17, 0, 0.25)); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add('column', [V(q.x + i * 0.12, 0.25, q.z + j * 0.12), V(q.x + i * 0.12, M.spring, q.z + j * 0.12)]); });
  at('column', n, 1.4, 5);

  // The three levels of the wall
  const level = (z0, z1, x, y) => [V(x, y, z0), V(x, y, z1)];
  both(s => spans.forEach(([z0, z1]) => {
    const x = s * n, mid = (z0 + z1) / 2;
    add('arcade', arch(V(x, M.arcade[0], z0), V(x, M.arcade[0], z1), M.arcade[1] - M.arcade[0]));
    add('triforium', level(z0, z1, x, M.triforium[0]), level(z0, z1, x, M.triforium[1]));
    for (let i = 0; i < 4; i++) add('triforium', opening(V(x, M.triforium[0], z0 + (z1 - z0) * (i + 0.5) / 4), Z, 0.6, 1.05));
    add('clerestory', opening(V(x, M.clerestory[0], mid), Z, 1.7, 2.9), level(z0, z1, x, M.clerestory[0] - 0.15));
    const w = V(x, M.clerestory[0], mid);
    add('tracery', opening(w.clone().add(V(0, 0, 0.4)), Z, 0.75, 1.9), opening(w.clone().add(V(0, 0, -0.4)), Z, 0.75, 1.9), ring(V(x, 8.35, mid), 0.36, Z, V(0, 1, 0), 24));
    add('window', opening(V(s * a, 1.1, mid), Z, 1.1, 2.7));
    add('rib', arch(V(x, M.arcade[0], z0), V(s * a, M.arcade[0], z0), 1.7));           // small vault of the aisle
  }));
  at('arcade', n, M.arcade[1], 6.5); at('triforium', n, 5.5, 9.5); at('clerestory', n, 7.6, 3.5); at('window', a, 2.6, 6.5); at('tracery', -n, 8.35, 6.5);

  // Vault: cross ribs in every bay, the ceiling as fine lines between them
  const top = (z0, z1) => V(0, M.vault, (z0 + z1) / 2);
  [[14, 11], ...spans, [2, -3]].forEach(([z0, z1]) => {
    add('rib', arch(V(-n, M.spring, z0), V(n, M.spring, z1), M.vault - M.spring, 12), arch(V(n, M.spring, z0), V(-n, M.spring, z1), M.vault - M.spring, 12));
    add('keystone', ring(top(z0, z1), 0.24, X, Z, 16), ring(top(z0, z1).setY(M.vault - 0.18), 0.16, X, Z, 16));
    for (const t of [0.25, 0.5, 0.75]) add('vault', arch(V(-n, M.spring + 1.2, z0 + (z1 - z0) * t), V(n, M.spring + 1.2, z0 + (z1 - z0) * t), M.vault - M.spring - 1.2, 8));
  });
  [14, ...M.rows, ...M.choir].forEach(z => add('rib', arch(V(-n, M.spring, z), V(n, M.spring, z), M.vault - M.spring, 12)));
  [36, 72, 108, 144].forEach(d => add('rib', arch(round(n, d, M.spring), round(n, d + 180, M.spring), M.vault - M.spring, 12).slice(0, 13)));
  add('vault', [V(0, M.vault, F), V(0, M.vault, M.apse)]);
  at('rib', 1.25, 9.2, 10.2); at('vault', -1.2, 9.4, 3.5); at('keystone', 0, M.vault, 6.5);

  // One bay as an example
  add('bay', ...box(-n, n, 5, 8, 0, M.spring)); el('bay').areas.push({ pts: [[-n, 8], [n, 8], [n, 5], [-n, 5]], y: 0 }); at('bay', -n, 3.2, 5);

  // Main front: towers, portals, rose, gable
  both(s => {
    const x0 = s * n, x1 = s * 5.5, c = s * 4;
    add('tower', ...box(x0, x1, M.tower, F, 0, M.towerTop), ...[4.7, 9.9].map(y => box(x0, x1, M.tower, F, y, y)[0]));
    for (const d of [-0.65, 0.65]) add('tower', opening(V(c + d, 10.5, F), X, 0.85, 3));
    add('tower', opening(V(c, 5.4, F), X, 1.1, 3.8), ...[[x0, F], [x1, F], [x0, M.tower], [x1, M.tower]].flatMap(([x, z]) => pyramid(x, z, 0.22, M.towerTop, M.towerTop + 1.3)));
    add('portal', opening(V(c, 0, F), X, 1.8, 3.4), opening(V(c, 0, F - 0.25), X, 1.4, 3));
  });
  add('portal', opening(V(0, 0, F), X, 3, 4.5), opening(V(0, 0, F - 0.25), X, 2.5, 4), opening(V(0, 0, F - 0.5), X, 2, 3.5), [V(0, 0, F - 0.5), V(0, 2, F - 0.5)]);
  at('tower', -5.5, 12.3, F); at('portal', 0.6, 1.6, F);
  const c = V(0, 7.3, F), Y = V(0, 1, 0);
  add('rose', ring(c, 2.05, X, Y, 64), ring(c, 1.92, X, Y, 64), ring(c, 0.4, X, Y, 24));
  for (let i = 0; i < 8; i++) {
    const t = Math.PI / 2 + i * Math.PI / 4, d = V(Math.cos(t), Math.sin(t), 0), u = V(-d.y, d.x, 0), P = (r, w) => c.clone().addScaledVector(d, r).addScaledVector(u, w);
    add('rose', [P(0.48, -0.13), P(1.3, -0.45), P(1.6, -0.36), P(1.84, 0), P(1.6, 0.36), P(1.3, 0.45), P(0.48, 0.13), P(0.48, -0.13)]);
  }
  at('rose', 1, 8.6, F);
  add('facade', [V(-5.5, 0, F), V(-5.5, M.towerTop, F), V(-n, M.towerTop, F), V(-n, M.eaves, F), V(n, M.eaves, F), V(n, M.towerTop, F), V(5.5, M.towerTop, F), V(5.5, 0, F), V(-5.5, 0, F)], [V(-5.5, 4.7, F), V(5.5, 4.7, F)]);
  at('facade', 5.5, 6.4, F);
  const gable = (p, u) => { const l = p.clone().addScaledVector(u, -n), r = p.clone().addScaledVector(u, n); add('gable', [l, p.clone().setY(M.ridge + 0.3), r, l], ring(p.clone().setY(M.eaves + 1), 0.45, u, Y, 24)); };
  gable(V(0, M.eaves, F), X);
  both(s => gable(V(s * arm, M.eaves, -0.5), Z));
  at('gable', arm, 11.6, -0.5);

  // Roof and spire; side walls of the transept
  both(s => {
    add('roof', [V(s * n, M.eaves, F), V(s * n, M.eaves, 2), V(s * arm, M.eaves, 2)], [V(s * arm, M.eaves, -3), V(s * n, M.eaves, -3), V(s * n, M.eaves, M.apse)], [V(0, M.ridge, -0.5), V(s * arm, M.ridge, -0.5)]);
    for (const z of [2, -3]) add('roof', [V(s * n, M.eaves, z), V(0, M.ridge, -0.5)]);
    for (const z of [11, 8, 5, -6, -9]) add('roof', [V(s * n, M.eaves, z), V(0, M.ridge, z)]);
    for (const [z0, z1] of [[11, 2], [-3, -9]]) { add('roof', [V(s * a, 4.7, z0), V(s * a, 4.7, z1)], [V(s * a, 4.7, z0), V(s * n, 6.2, z0)], [V(s * a, 4.7, z1), V(s * n, 6.2, z1)]); }
    for (const z of [2, -3]) add('transept', [V(s * arm, 0, z), V(s * arm, M.eaves, z)]);
    add('window', ...[-1.4, 0, 1.4].map(d => opening(V(s * arm, 2, d - 0.5), Z, 1.1, 6)));
  });
  add('roof', [V(0, M.ridge, F), V(0, M.ridge, M.apse)], [0, 36, 72, 108, 144, 180].map(d => round(n, d, M.eaves)), ...[36, 72, 108, 144].map(d => [round(n, d, M.eaves), V(0, M.ridge, M.apse)]), half(a, 20).map(([x, z]) => V(x, 4.7, z)));
  at('roof', 1.25, 11.4, -6);
  add('spire', ...box(-0.55, 0.55, -1.05, 0.05, M.ridge - 0.5, M.ridge + 1.6), ...pyramid(0, -0.5, 0.7, M.ridge + 1.6, 20)); at('spire', 0, 17.5, -0.5);

  // Supports: flying buttresses along the nave and the choir, and around the apse
  const support = (foot, wall) => {
    const d = wall.clone().sub(foot).setY(0).normalize(), start = foot.clone().addScaledVector(d, 0.35), k = 14;
    add('buttress', ...box(foot.x - 0.35, foot.x + 0.35, foot.z - 0.35, foot.z + 0.35, 0, M.pierTop));
    add('pinnacle', ...pyramid(foot.x, foot.z, 0.35, M.pierTop, M.pierTop + 1.9));
    const lineAt = (y0, y1, bow) => Array.from({ length: k + 1 }, (_, i) => { const t = i / k; return start.clone().lerp(wall, t).setY(bow ? y0 + (y1 - y0) * Math.sin(t * Math.PI / 2) : y0 + (y1 - y0) * t); });
    add('flyer', lineAt(M.pierTop, 8.7, false), lineAt(M.pierTop - 1.5, 8.4, true));
  };
  both(s => [8, 5, -6].forEach(z => support(V(s * M.pier, 0, z), V(s * n, 0, z))));
  for (const d of [18, 63, 117, 162]) support(round(M.pier, d), round(n, d));
  at('flyer', 5.2, 7.3, 8); at('buttress', M.pier + 0.35, 2.6, 5); at('pinnacle', -M.pier, 8.2, 8);

  // Below the floor
  const o = 0.8, plan = [[-6.2, F + o], [6.2, F + o], [6.2, M.tower], [M.pier + o, M.tower], [M.pier + o, 2 + o], [arm + o, 2 + o], [arm + o, -3 - o], [M.pier + o, -3 - o], ...half(M.pier + o), [-M.pier - o, -3 - o], [-arm - o, -3 - o], [-arm - o, 2 + o], [-M.pier - o, 2 + o], [-M.pier - o, M.tower], [-6.2, M.tower]];
  for (const y of [-0.05, M.ground]) add('foundation', [...plan, plan[0]].map(([x, z]) => V(x, y, z)));
  plan.filter((_, i) => i < 8 || i > 32 || i % 4 === 0).forEach(([x, z]) => add('foundation', [V(x, -0.05, z), V(x, M.ground, z)]));
  at('foundation', 6.2, -0.35, F + o);
  add('crypt', ...box(-n, n, -9, -3, -2.6, M.ground)); for (const z of [-3, -5, -7, -9]) add('crypt', arch(V(-n, -2, z), V(0, -2, z), 1.2), arch(V(0, -2, z), V(n, -2, z), 1.2));
  at('crypt', n, -2, -6);
  return E;
}
