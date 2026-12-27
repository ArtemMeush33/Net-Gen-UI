// The plan of the building: where every place is. Front (W) = +z, round end (E) = -z, S = +x, N = -x.
// Nave = processing. Round end = the project: core in the middle, one chapel per part around it.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const E = CONFIG.end, N = CONFIG.nave;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function makePlan(steps, partCount) {
  const naveLength = (steps + 1) * N.bay, choirLength = E.choirBays * N.bay;
  const reach = E.ambulatory + E.chapel + CONFIG.supports.distance + CONFIG.foundation.margin; // from the core to the edge of the foundation
  const front = (naveLength + choirLength + reach) / 2; // the vertical axis goes through the middle of the whole building
  const rows = Array.from({ length: steps + 2 + E.choirBays }, (_, i) => front - i * N.bay);
  const naveEnd = rows[steps + 1], apse = rows.at(-1);
  // A point around the core. 0 degrees = S side, 90 = the far end (E), 180 = N side
  const around = (r, deg, y = 0) => { const a = deg * Math.PI / 180; return V(Math.cos(a) * r, y, apse - Math.sin(a) * r); };
  // One place per part, in the order of the rose: from the N side around the end to the S side.
  // The first and the last stand beside the choir, the others around the apse.
  const inRound = Math.max(partCount - 2, 1), step = 180 / inRound;
  const places = Array.from({ length: partCount }, (_, i) => {
    const side = i === 0 ? -1 : i === partCount - 1 ? 1 : 0;
    if (side) return { dir: V(side, 0, 0), foot: r => V(side * r, 0, apse + choirLength / 2) };
    const deg = 180 - step * (i - 0.5);
    return { dir: around(1, deg).sub(V(0, 0, apse)), foot: r => around(r, deg) };
  });
  return { rows, front, naveEnd, apse, choirLength, reach, around, places, step };
}

// Line that follows the choir and the apse at a distance r from the middle, from the S side to the N side
export function aroundEnd(plan, r, y, from = plan.naveEnd, n = 36) {
  return [V(r, y, from), ...Array.from({ length: n + 1 }, (_, i) => plan.around(r, i / n * 180, y)), V(-r, y, from)];
}

// Chapel: a small half-round room that opens to the ambulatory
export function chapel(place) {
  const { dir } = place, r = E.chapel, across = V(-dir.z, 0, dir.x);
  const middle = place.foot(E.ambulatory);
  const edge = y => Array.from({ length: 7 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 6; return middle.clone().addScaledVector(dir, Math.cos(a) * r).addScaledVector(across, Math.sin(a) * r).setY(y); });
  const low = edge(0.02), high = edge(E.chapelWall), top = middle.clone().setY(E.chapelTop);
  const lines = [];
  const add = pts => { for (let i = 1; i < pts.length; i++) lines.push(pts[i - 1], pts[i]); };
  add([...low, low[0]]); add([...high, high[0]]);
  low.forEach((p, i) => { add([p, high[i]]); if (i % 2 === 0) add([high[i], top]); });
  const glass = [];
  for (let i = 1; i < 7; i++) {
    glass.push(low[i - 1], low[i], high[i], low[i - 1], high[i], high[i - 1]); // wall
    glass.push(low[0], low[i - 1], low[i]);                                   // floor
  }
  return { lines, glass, top, middle: middle.clone().addScaledVector(dir, r * 0.4).setY(1.2) };
}
