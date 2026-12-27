// Two simpler versions of the same cathedral. Part ids, and so the numbers, are the same as in model.js.
// Same result: { id: { lines, areas: [{ pts: [[x, z]...], y }], at } }, plus "guide": faint helper lines without a name.
import * as THREE from 'three';
import { M, V, X, Z, arch, opening, ring, round, half } from './model.js';

const { nave: n, aisle: a, arm, front: F } = M;
const COLUMNS = [14, ...M.rows, ...M.choir]; // columns in a row, front to back
const APSE = [36, 72, 108, 144];

function start() {
  const E = {}, el = id => (E[id] ||= { lines: [], areas: [], at: null });
  const add = (id, ...lines) => el(id).lines.push(...lines);
  const area = (id, y, pts) => { el(id).areas.push({ pts, y }); add(id, [...pts, pts[0]].map(([x, z]) => V(x, y, z))); };
  const at = (id, x, y, z) => { el(id).at = V(x, y, z); };
  // A gallery along the nave and around the choir, between two distances from the middle
  const gallery = (id, y, r0, r1) => {
    for (const s of [-1, 1]) area(id, y, [[s * r0, F], [s * r1, F], [s * r1, 2], [s * r0, 2]]);
    area(id, y, [[r1, -3], ...half(r1), [-r1, -3], [-r0, -3], ...half(r0).reverse(), [r0, -3]]);
  };
  // The ground floor, divided into spaces
  const floor = () => {
    area('nave', 0, [[-n, F], [n, F], [n, 2], [-n, 2]]); at('nave', 0, 0, 7);
    for (const s of [-1, 1]) {
      area('aisle', 0, [[s * n, F], [s * a, F], [s * a, 2], [s * n, 2]]);
      area('transept', 0, [[s * n, 2], [s * arm, 2], [s * arm, -3], [s * n, -3]]);
    }
    at('aisle', 3.7, 0, 9); at('transept', 7.2, 0, -0.5);
    area('crossing', 0, [[-n, 2], [n, 2], [n, -3], [-n, -3]]); at('crossing', 0, 0, -0.5);
    area('choir', 0, [[-n, -3], [n, -3], [n, -9], [-n, -9]]); at('choir', 1.2, 0, -5);
    area('apse', 0, half(n)); at('apse', 0, 0, -10.8);
    area('ambulatory', 0, [[a, -3], ...half(a), [-a, -3], [-n, -3], ...half(n).reverse(), [n, -3]]); at('ambulatory', -3.7, 0, -7.5);
    for (const d of [36, 90, 144]) {
      const c = round(a, d);
      area('chapel', 0, Array.from({ length: 13 }, (_, i) => { const t = (d - 90 + i * 15) * Math.PI / 180; return [c.x + Math.cos(t) * 1.3, c.z - Math.sin(t) * 1.3]; }));
    }
    at('chapel', 4.9, 0, -12.6);
  };
  const o = 0.8;
  const base = [[-a - o, F + o], [a + o, F + o], [a + o, 2 + o], [arm + o, 2 + o], [arm + o, -3 - o], [6.9, -3 - o], ...half(6.9), [-6.9, -3 - o], [-arm - o, -3 - o], [-arm - o, 2 + o], [-a - o, 2 + o]];
  const cross = [[-n, F], [n, F], [n, 2], [arm, 2], [arm, -3], [n, -3], ...half(n), [-n, -3], [-arm, -3], [-arm, 2], [-n, 2]];
  return { E, add, area, at, gallery, floor, base, cross };
}

// BASIC: only horizontal surfaces, one above another
export function buildBasic() {
  const { E, add, area, at, gallery, floor, base, cross } = start();
  area('crypt', -2.6, [[-n, -3], [n, -3], [n, -9], [-n, -9]]); at('crypt', n, -2.6, -6);
  area('foundation', M.ground, base); at('foundation', a + 0.8, M.ground, F + 0.8);
  floor();
  gallery('triforium', M.triforium[0], n, a); at('triforium', a, M.triforium[0], 10);
  gallery('clerestory', M.clerestory[0], n, n + 0.8); at('clerestory', n + 0.8, M.clerestory[0], 6);
  area('vault', M.vault, cross); at('vault', n, M.vault, 11);
  const up = (x, z, y0, y1) => add('guide', [V(x, y0, z), V(x, y1, z)]);
  for (const s of [-1, 1]) {
    for (const [x, z] of [[n, F], [arm, 2], [arm, -3], [n, 2], [n, -3]]) up(s * x, z, 0, M.vault);
    up(s * a, F, 0, M.triforium[0]);
    for (const z of [-3, -9]) up(s * n, z, -2.6, 0);
  }
  up(0, M.apse - n, 0, M.vault);
  return E;
}

// MEDIUM: the parts we are likely to use, each drawn as simply as possible
export function buildMedium() {
  const { E, add, area, at, gallery, floor, base } = start();
  area('foundation', M.ground, base); at('foundation', a + 0.8, M.ground, F + 0.8);
  floor();
  // Rows of columns: slim square pillars, the strongest vertical lines. Faint arches show how they stand together
  const spots = [...COLUMNS.flatMap(z => [V(n, 0, z), V(-n, 0, z)]), ...APSE.map(d => round(n, d))], f = 0.2;
  for (const p of spots) {
    const sq = y => [[-f, -f], [f, -f], [f, f], [-f, f], [-f, -f]].map(([x, z]) => V(p.x + x, y, p.z + z));
    add('column', sq(0), sq(M.spring), ...sq(0).slice(1).map(q => [q, q.clone().setY(M.spring)]));
  }
  at('column', n, 3.4, 5);
  const top = (x, z) => V(x, M.spring, z), rise = M.vault - M.spring;
  for (const z of COLUMNS) add('guide', arch(top(-n, z), top(n, z), rise, 12));
  for (const d of APSE) add('guide', arch(round(n, d, M.spring), round(n, d + 180, M.spring), rise, 12).slice(0, 13));
  add('guide', [V(0, M.vault, F), V(0, M.vault, M.apse)]);
  // Main front: outline, rose and input windows
  add('facade', [V(-a, 0, F), V(-a, 4.7, F), V(-n, M.spring, F), ...arch(top(-n, F), top(n, F), rise, 12), V(n, M.spring, F), V(a, 4.7, F), V(a, 0, F), V(-a, 0, F)]);
  at('facade', a, 3.6, F);
  add('gable', [V(-n, M.spring, F), V(0, 13, F), V(n, M.spring, F)], [V(-1.25, 9.95, F), V(1.25, 9.95, F)]); at('gable', 0.6, 11.5, F);
  const c = V(0, 6.6, F), Y = V(0, 1, 0);
  add('rose', ring(c, 1.75, X, Y, 64), ring(c, 0.4, X, Y, 24));
  for (let i = 0; i < 8; i++) { const t = Math.PI / 8 + i * Math.PI / 4, d = V(Math.cos(t), Math.sin(t), 0); add('rose', [c.clone().addScaledVector(d, 0.4), c.clone().addScaledVector(d, 1.75)]); }
  at('rose', 0.9, 7.6, F);
  for (const x of [-1.5, 0, 1.5]) add('window', opening(V(x, 0.6, F), X, 1.15, 3.6));
  at('window', -1.5, 2.4, F);
  for (const s of [-1, 1]) {
    for (const z of [12.5, 9.5, 6.5, 3.5, -4.5, -7.5]) add('window', opening(V(s * a, 1.1, z), Z, 1.1, 2.7));
    for (const z of [-1.9, -0.5, 0.9]) add('window', opening(V(s * arm, 1.1, z), Z, 1.1, 5));
  }
  gallery('triforium', M.triforium[0], n, a); at('triforium', a, M.triforium[0], 8);
  // Supports outside: one line up and one half arch
  const support = (foot, wall) => {
    const q = 0.3, y = M.pierTop, sq = h => [[-q, -q], [q, -q], [q, q], [-q, q], [-q, -q]].map(([x, z]) => V(foot.x + x, h, foot.z + z));
    add('buttress', sq(0), [foot, foot.clone().setY(y)]);
    add('flyer', Array.from({ length: 17 }, (_, i) => foot.clone().lerp(wall, i / 16).setY(y + (8.6 - y) * Math.sin(i / 16 * Math.PI / 2))));
  };
  for (const s of [-1, 1]) for (const z of [11, 8, 5, -6]) support(V(s * M.pier, 0, z), V(s * n, 0, z));
  for (const d of [18, 63, 117, 162]) support(round(M.pier, d), round(n, d));
  at('flyer', 5.4, 7.7, 8); at('buttress', M.pier, 2.6, 5);
  return E;
}
