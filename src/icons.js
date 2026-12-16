// Mini SVG icons drawn from the SAME solids the 3D scene uses (lattice.js),
// so the shapes in the side panel match the shapes in the 3D view exactly.

import { v, octahedron, tetrahedron, truncatedOctahedron, cuboctahedron, tetraOnOctaFace, facesFromNormals } from './lattice.js';

const YAW = 0.62, PITCH = 0.42; // fixed 3/4 view
const STROKE = { 1: 1.3, 2: 0.95, 3: 0.6 };

function project(p) {
  const [x, y, z] = p;
  const x1 = x * Math.cos(YAW) - z * Math.sin(YAW);
  const z1 = x * Math.sin(YAW) + z * Math.cos(YAW);
  const y1 = y * Math.cos(PITCH) - z1 * Math.sin(PITCH);
  return [x1, -y1];
}

function edges(solid) {
  const seen = new Map();
  for (const f of solid.faces) {
    for (let i = 0; i < f.verts.length; i++) {
      const a = f.verts[i], b = f.verts[(i + 1) % f.verts.length];
      seen.set(a < b ? `${a}-${b}` : `${b}-${a}`, [solid.verts[a], solid.verts[b]]);
    }
  }
  return [...seen.values()];
}

// parts: [{ solid, order }]; extra: raw SVG drawn in the same coordinate box
function svgOf(parts, size = 22, pad = 2.5) {
  const segs = parts.flatMap(({ solid, order }) => edges(solid).map(([a, b]) => ({ a: project(a), b: project(b), w: STROKE[order] })));
  const xs = segs.flatMap(s => [s.a[0], s.b[0]]), ys = segs.flatMap(s => [s.a[1], s.b[1]]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const k = (size - pad * 2) / Math.max(maxX - minX, maxY - minY);
  const ox = (size - (maxX - minX) * k) / 2, oy = (size - (maxY - minY) * k) / 2;
  const P = ([x, y]) => `${(ox + (x - minX) * k).toFixed(2)},${(oy + (y - minY) * k).toFixed(2)}`;
  const lines = segs.map(s => `<path d="M${P(s.a)}L${P(s.b)}" stroke-width="${s.w}"/>`).join('');
  return wrap(lines, size);
}

const wrap = (inner, size = 22) =>
  `<svg class="ico" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

const scaleSolid = (s, k, off = [0, 0, 0]) => ({ ...s, verts: s.verts.map(p => v.add(v.mul(p, k), off)) });
const REG_TETRA = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
const cube = () => {
  const verts = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) verts.push([x, y, z]);
  return { verts, faces: facesFromNormals(verts, [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) };
};

export const ICONS = {
  person: svgOf([{ solid: octahedron([0, 0, 0]), order: 1 }]),
  agent: svgOf([{ solid: tetrahedron(REG_TETRA), order: 2 }]),
  skill: '<svg class="ico" viewBox="0 0 22 22" width="22" height="22" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.1"/><ellipse cx="11" cy="11" rx="6.5" ry="2.2" fill="none" stroke="currentColor" stroke-width="0.7"/></svg>',
  service: svgOf([{ solid: truncatedOctahedron([0, 0, 0]), order: 1 }]),
  frontend: svgOf([{ solid: cube(), order: 1 }], 22, 5),
  thirdParty: svgOf([{ solid: cuboctahedron([0, 0, 0]), order: 1 }]),
  face: svgOf([{ solid: octahedron([0, 0, 0]), order: 1 }, { solid: tetraOnOctaFace([0, 0, 0], [1, 1, 1]), order: 2 }]),
  edge: svgOf([{ solid: octahedron([0, 0, 0]), order: 1 }, { solid: octahedron([1, 1, 0]), order: 1 }]),
  point: svgOf([{ solid: octahedron([0, 0, 0]), order: 1 }, { solid: octahedron([2, 0, 0]), order: 1 }]),
  tasks: wrap([14, 10.5, 7].map((y, i) => `<path d="M4 ${y}l7 -3l7 3l-7 3z" stroke-width="${i === 2 ? 1.1 : 0.8}"/>`).join('')),
  links: wrap('<path d="M3 17C5 4 17 4 19 17" stroke-width="1"/><circle cx="3" cy="17" r="1.3" fill="currentColor"/><circle cx="19" cy="17" r="1.3" fill="currentColor"/>'),
  threads: wrap('<path d="M4 6L18 9M4 11L18 12M4 16L18 15" stroke-width=".6"/><path d="M4 4V18M18 7V17" stroke-width="1.2"/>'),
  space: wrap('<path d="M3 7L11 3L19 7V15L11 19L3 15Z" stroke-width=".7" stroke-dasharray="1.5 1.5"/>' +
    [[7, 9], [11, 7], [15, 9], [7, 13], [11, 11], [15, 13], [11, 15]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".8" fill="currentColor" stroke="none"/>`).join('')),
  dots: wrap([[5, 7], [11, 7], [17, 7], [8, 12], [14, 12], [5, 17], [11, 17], [17, 17]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1 : 1.3}" fill="currentColor" stroke="none"/>`).join('')),
  activity: wrap('<path d="M3 17C5 5 17 5 19 17" stroke-width=".9" stroke-dasharray="2 1.6"/><circle cx="14.5" cy="9.2" r="2.2" fill="#ff6a00" stroke="none"/>'),
};
