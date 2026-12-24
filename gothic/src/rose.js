// Rose window: the project core. Everything here is calculated from the data:
// the inner ring has one window per part, the outer ring one window per component.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const R = CONFIG.rose;
const polar = (r, a) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);

// A window between two angles and two radii, with a pointed Gothic arch at the outer end
function lancet(a0, a1, r0, r1) {
  const mid = (a0 + a1) / 2, half = (a1 - a0) / 2;
  const spring = r0 + (r1 - r0) * R.archStart;
  const width = r => half - R.gap / r;
  const side = [];
  for (let i = 0; i <= 6; i++) { const r = r0 + (spring - r0) * i / 6; side.push([width(r), r]); }
  for (let i = 1; i <= 14; i++) { // equilateral arch: two circles that meet in a point
    const t = Math.PI / 3 * i / 14;
    const r = spring + (r1 - spring) * Math.sin(t) / Math.sin(Math.PI / 3);
    side.push([width(r) * Math.max(0, 2 * Math.cos(t) - 1), r]);
  }
  const base = [];
  for (let i = 1; i < 10; i++) base.push(polar(r0, mid - width(r0) + 2 * width(r0) * i / 10));
  return [
    ...side.map(([w, r]) => polar(r, mid + w)),
    ...side.slice(0, -1).reverse().map(([w, r]) => polar(r, mid - w)),
    ...base,
  ];
}

export function circle(r, n = 128) {
  return Array.from({ length: n }, (_, i) => polar(r, i / n * Math.PI * 2));
}

export function layoutRose(data) {
  const step = Math.PI * 2 / data.parts.length;
  const cells = [{ id: 'core', kind: 'core', data: data.meta, color: '#ffffff', outline: circle(R.core, 64), center: new THREE.Vector2() }];
  data.parts.forEach((part, i) => {
    const angle = Math.PI / 2 - i * step; // clockwise from the top
    const color = CONFIG.partColors[i % CONFIG.partColors.length];
    cells.push({ id: part.id, kind: 'part', data: part, color, angle,
      outline: lancet(angle - step / 2, angle + step / 2, ...R.inner), center: polar((R.inner[0] + R.inner[1]) / 2 + 0.1, angle) });
    const own = data.components.filter(c => c.part === part.id);
    own.forEach((c, k) => {
      const from = angle + step / 2 - step * k / own.length, to = from - step / own.length;
      cells.push({ id: c.id, kind: 'component', part: part.id, data: c, color,
        outline: lancet(to, from, ...R.outer), center: polar((R.outer[0] + R.outer[1]) / 2, (from + to) / 2) });
    });
  });
  return cells;
}
