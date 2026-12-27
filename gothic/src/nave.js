// Skeleton of the building: columns, arches and vault ribs. No walls, so the inside is always visible.
// The number of column rows comes from the process: front, one row per filter, then the choir. The round end closes it.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { aroundEnd } from './plan.js';

const N = CONFIG.nave;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Pointed arch between two points at the same height, as a list of points
export function arch(a, b, rise, n = 14) {
  const pts = [];
  for (let i = 0; i <= n * 2; i++) {
    const t = Math.PI / 3 * (i <= n ? i / n : 2 - i / n);          // two circles that meet in a point
    const x = 1 - Math.cos(t), k = i <= n ? x : 1 - x;             // share of the way from a to b
    pts.push(a.clone().lerp(b, k).setY(a.y + rise * Math.sin(t) / Math.sin(Math.PI / 3)));
  }
  return pts;
}

export function buildNave(plan) {
  const { rows, around, step } = plan, E = CONFIG.end, G = CONFIG.gallery;
  const out = [];
  const add = pts => { for (let i = 1; i < pts.length; i++) out.push(pts[i - 1], pts[i]); };
  const rise = N.half * Math.sqrt(3); // equilateral arch
  const ring = (x, y, z, r) => add(Array.from({ length: 9 }, (_, i) => V(x + Math.cos(i * Math.PI / 4) * r, y, z + Math.sin(i * Math.PI / 4) * r)));
  const column = (x, z, height) => {
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, c = Math.cos(a) * N.column, s = Math.sin(a) * N.column; add([V(x + c, 0, z + s), V(x + c, height, z + s)]); }
      ring(x, 0.02, z, N.column * 2); ring(x, 0.3, z, N.column); ring(x, height - 0.3, z, N.column); ring(x, height, z, N.column * 1.9);
  };
  rows.forEach((z, i) => {
    for (const x of [-N.half, N.half]) {
      column(x, z, N.spring);
      if (i === rows.length - 1) continue;
      const next = rows[i + 1];
      add(arch(V(x, N.arcade[0], z), V(x, N.arcade[0], next), N.arcade[1] - N.arcade[0]));
      add(arch(V(x, N.spring, z), V(x, N.spring, next), N.bay * 0.85));
      add(arch(V(x, N.spring, z), V(-x, N.spring, next), rise, 18)); // diagonal rib
    }
    add(arch(V(-N.half, N.spring, z), V(N.half, N.spring, z), rise, 18));
  });
  add([V(0, N.spring + rise, rows[0]), V(0, N.spring + rise, rows.at(-1))]);

  // Round end: columns around the core, ribs that meet above it, the path around, columns between the chapels
  const turns = Array.from({ length: Math.round(180 / step) + 1 }, (_, i) => i * step);
  turns.forEach((deg, i) => {
    const p = around(N.half, deg), q = around(E.ambulatory, deg);
    if (i && i < turns.length - 1) {
      column(p.x, p.z, N.spring);
      add(arch(p.clone().setY(N.spring), around(N.half, deg + 180, N.spring), rise, 18).slice(0, 19)); // half an arch, up to the top
    }
    column(q.x, q.z, E.outerColumn);
    add([q.setY(E.outerColumn), p.clone().setY(N.arcade[1])]);
    if (i === turns.length - 1) return;
    add(arch(p.setY(N.arcade[0]), around(N.half, turns[i + 1], N.arcade[0]), N.arcade[1] - N.arcade[0]));
    add(arch(around(N.half, deg, N.spring), around(N.half, turns[i + 1], N.spring), N.bay * 0.6));
  });
  for (const x of [-1, 1]) column(x * E.ambulatory, plan.naveEnd, E.outerColumn);
  add(aroundEnd(plan, E.ambulatory, 0.02));
  add(aroundEnd(plan, N.half, 0.02));
  add(aroundEnd(plan, E.ambulatory, E.outerColumn));
  // Gallery: two edges and a railing, along the nave and around the end
  for (const [r, y] of [[N.half, G.y], [N.half + G.width, G.y], [N.half + G.width, G.y + 0.7]]) add(aroundEnd(plan, r, y, plan.front));
  return out;
}
