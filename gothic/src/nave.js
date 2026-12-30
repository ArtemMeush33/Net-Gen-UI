// Skeleton of the building: columns and side arches. No walls, so the inside is always visible.
// No roof: the columns go up without an end.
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
  const rising = []; // the upper part of the columns, drawn separately because it fades out
  const ring = (x, y, z, r) => add(Array.from({ length: 9 }, (_, i) => V(x + Math.cos(i * Math.PI / 4) * r, y, z + Math.sin(i * Math.PI / 4) * r)));
  const column = (x, z, height) => { // no height = goes up without an end
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2, px = x + Math.cos(a) * N.column, pz = z + Math.sin(a) * N.column;
      add([V(px, 0, pz), V(px, height ?? N.open, pz)]);
      const n = 24, up = i => V(px, N.open + (N.top - N.open) * (i / n) ** 1.5, pz);
      if (!height) for (let i = 0; i < n; i++) rising.push(up(i), up(i + 1));
    }
    ring(x, 0.02, z, N.column * 2); ring(x, 0.3, z, N.column);
    if (height) { ring(x, height - 0.3, z, N.column); ring(x, height, z, N.column * 1.9); } // only a low column has a top
  };
  rows.forEach((z, i) => {
    for (const x of [-N.half, N.half]) {
      column(x, z);
      if (i === rows.length - 1) continue;
      const next = rows[i + 1];
      add(arch(V(x, N.arcade[0], z), V(x, N.arcade[0], next), N.arcade[1] - N.arcade[0]));
    }
  });

  // Round end: columns around the core, the path around, columns between the chapels
  const turns = Array.from({ length: Math.round(180 / step) + 1 }, (_, i) => i * step);
  turns.forEach((deg, i) => {
    const p = around(N.half, deg), q = around(E.ambulatory, deg);
    if (i && i < turns.length - 1) column(p.x, p.z);
    column(q.x, q.z, E.outerColumn);
    add([q.setY(E.outerColumn), p.clone().setY(N.arcade[1])]);
    if (i === turns.length - 1) return;
    add(arch(p.setY(N.arcade[0]), around(N.half, turns[i + 1], N.arcade[0]), N.arcade[1] - N.arcade[0]));
  });
  for (const x of [-1, 1]) column(x * E.ambulatory, plan.naveEnd, E.outerColumn);
  add(aroundEnd(plan, E.ambulatory, 0.02));
  add(aroundEnd(plan, N.half, 0.02));
  add(aroundEnd(plan, E.ambulatory, E.outerColumn));
  // Gallery: two edges and a railing, along the nave and around the end
  for (const [r, y] of [[N.half, G.y], [N.half + G.width, G.y], [N.half + G.width, G.y + 0.7]]) add(aroundEnd(plan, r, y, plan.front));
  return { skeleton: out, rising };
}
