// Skeleton of the building: columns, arches and vault ribs. No walls, so the inside is always visible.
// The number of column rows comes from the process: front, one row per filter, back.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const N = CONFIG.nave;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function rowsFor(steps) { // z of each row, front to back, centred on the vertical axis
  return Array.from({ length: steps + 2 }, (_, i) => ((steps + 1) / 2 - i) * N.bay);
}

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

export function buildNave(rows) {
  const out = [];
  const add = pts => { for (let i = 1; i < pts.length; i++) out.push(pts[i - 1], pts[i]); };
  const rise = N.half * Math.sqrt(3); // equilateral arch
  const ring = (x, y, z, r) => add(Array.from({ length: 9 }, (_, i) => V(x + Math.cos(i * Math.PI / 4) * r, y, z + Math.sin(i * Math.PI / 4) * r)));
  rows.forEach((z, i) => {
    for (const x of [-N.half, N.half]) {
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, c = Math.cos(a) * N.column, s = Math.sin(a) * N.column; add([V(x + c, 0, z + s), V(x + c, N.spring, z + s)]); }
      ring(x, 0.02, z, N.column * 2); ring(x, 0.3, z, N.column); ring(x, N.spring - 0.3, z, N.column); ring(x, N.spring, z, N.column * 1.9);
      if (i === rows.length - 1) continue;
      const next = rows[i + 1];
      add(arch(V(x, N.arcade[0], z), V(x, N.arcade[0], next), N.arcade[1] - N.arcade[0]));
      add([V(x, N.gallery, z), V(x, N.gallery, next)]);
      add(arch(V(x, N.spring, z), V(x, N.spring, next), N.bay * 0.85));
      add(arch(V(x, N.spring, z), V(-x, N.spring, next), rise, 18)); // diagonal rib
    }
    add(arch(V(-N.half, N.spring, z), V(N.half, N.spring, z), rise, 18));
  });
  add([V(0, N.spring + rise, rows[0]), V(0, N.spring + rise, rows.at(-1))]);
  return out;
}
