// Geometry of the solids and of the space-filling lattices they live on.
// Everything here is plain math (arrays of [x, y, z]); no Three.js.
//
// Two lattices are used:
//  - Tetra-octa honeycomb (people + agents): vertices on the FCC lattice
//    (integer points with even x+y+z). Octahedra sit at odd-sum points,
//    tetrahedra fill the gaps. This is the "close-packed spheres" geometry
//    of the Flower of Life in 3D.
//  - Bitruncated cubic honeycomb (technical organism): truncated octahedra
//    centred on a BCC lattice. Hexagon face = strongest contact, square face = medium.

export const v = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mid: (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
  centroid: (pts) => { const c = [0, 0, 0]; pts.forEach(p => { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }); return v.mul(c, 1 / pts.length); },
  key: (a) => a.map(x => Math.round(x * 1000) / 1000).join(','),
};

// ---------- generic convex solid helpers ----------

// Build ordered faces: for each face normal, take the vertices that lie furthest
// along it and sort them by angle around the normal.
export function facesFromNormals(verts, normals) {
  return normals.map(n => {
    const nn = v.norm(n);
    const max = Math.max(...verts.map(p => v.dot(p, nn)));
    const idx = verts.map((p, i) => [p, i]).filter(([p]) => Math.abs(v.dot(p, nn) - max) < 1e-6).map(([, i]) => i);
    const c = v.centroid(idx.map(i => verts[i]));
    const ref = v.norm(v.sub(verts[idx[0]], c));
    const ref2 = v.cross(nn, ref);
    idx.sort((a, b) => {
      const da = v.sub(verts[a], c), db = v.sub(verts[b], c);
      return Math.atan2(v.dot(da, ref2), v.dot(da, ref)) - Math.atan2(v.dot(db, ref2), v.dot(db, ref));
    });
    return { verts: idx, normal: nn };
  });
}

const signs3 = [];
for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) signs3.push([a, b, c]);
const axes6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

function perms(t) {
  const out = new Map();
  const p = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const s of signs3) for (const q of p) {
    const r = [t[q[0]] * s[0], t[q[1]] * s[1], t[q[2]] * s[2]];
    out.set(v.key(r), r);
  }
  return [...out.values()];
}

// ---------- solids (unit templates, centred at origin) ----------

// Octahedron: vertices on the axes at distance 1 (decided: "size 1").
export function octahedron(c) {
  const verts = axes6.map(a => v.add(c, a));
  const local = axes6;
  const faces = facesFromNormals(local, signs3);
  return { kind: 'octahedron', center: c, verts, faces };
}

// Regular tetrahedron from 4 explicit vertices.
export function tetrahedron(verts) {
  const c = v.centroid(verts);
  const faces = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]].map(f => {
    const other = [0, 1, 2, 3].find(i => !f.includes(i));
    const fc = v.centroid(f.map(i => verts[i]));
    let n = v.norm(v.cross(v.sub(verts[f[1]], verts[f[0]]), v.sub(verts[f[2]], verts[f[0]])));
    if (v.dot(n, v.sub(fc, verts[other])) < 0) { n = v.mul(n, -1); f = [f[0], f[2], f[1]]; }
    return { verts: f, normal: n };
  });
  return { kind: 'tetrahedron', center: c, verts, faces };
}

// Truncated octahedron: vertices = permutations of (0, ±1, ±2). Centres on a BCC lattice with spacing 4.
const TO_LOCAL = perms([0, 1, 2]);
const TO_FACES = facesFromNormals(TO_LOCAL, [...axes6, ...signs3]);
export function truncatedOctahedron(c, scale = 1) {
  const verts = TO_LOCAL.map(p => v.add(c, v.mul(p, scale)));
  return {
    kind: 'truncatedOctahedron', center: c, verts,
    faces: TO_FACES.map(f => ({ ...f, shape: f.verts.length === 6 ? 'hexagon' : 'square' })),
  };
}

// Cuboctahedron: vertices = permutations of (±1, ±1, 0). Used for third-party organisms.
const CUBO_LOCAL = perms([1, 1, 0]);
const CUBO_FACES = facesFromNormals(CUBO_LOCAL, [...axes6, ...signs3]);
export function cuboctahedron(c, scale = 1) {
  return { kind: 'cuboctahedron', center: c, verts: CUBO_LOCAL.map(p => v.add(c, v.mul(p, scale))), faces: CUBO_FACES };
}

// Cube with one body diagonal along `dir`, touching point `tip` with one vertex (frontends, point contact).
export function cubeOnVertex(tip, dir, side) {
  const d = v.norm(dir);
  const local = signs3.map(s => v.mul(s, side / 2));
  // rotate (1,1,1)/sqrt3 -> -d so that vertex (-1,-1,-1) points back to the tip
  const from = v.norm([-1, -1, -1]);
  const to = v.mul(d, -1);
  const R = rotationBetween(from, to);
  const center = v.add(tip, v.mul(d, side * Math.sqrt(3) / 2));
  const verts = local.map(p => v.add(center, applyMat(R, p)));
  const faces = facesFromNormals(local, axes6);
  return { kind: 'cube', center, verts, faces };
}

function rotationBetween(a, b) {
  const c = v.dot(a, b);
  const ax = v.cross(a, b);
  const s = v.len(ax);
  if (s < 1e-9) return c > 0 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : [[-1, 0, 0], [0, -1, 0], [0, 0, 1]];
  const k = v.mul(ax, 1 / s);
  const K = [[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]];
  const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const KK = matMul(K, K);
  return I.map((row, i) => row.map((x, j) => x + s * K[i][j] + (1 - c) * KK[i][j]));
}
const matMul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
const applyMat = (M, p) => M.map(r => r[0] * p[0] + r[1] * p[1] + r[2] * p[2]);

// ---------- lattices ----------

// Tetra-octa honeycomb: octahedron centres (odd x+y+z) that can touch octahedron c.
export const OCTA_EDGE_NEIGHBOURS = perms([1, 1, 0]);   // 12, share an edge
export const OCTA_POINT_NEIGHBOURS = axes6.map(a => v.mul(a, 2)); // 6, share a vertex

// The tetrahedron sitting on octahedron face with sign vector s (s = [±1,±1,±1]).
// Its apex is the lattice point c + s, so it is exactly a honeycomb cell.
export function tetraOnOctaFace(c, s) {
  return tetrahedron([v.add(c, [s[0], 0, 0]), v.add(c, [0, s[1], 0]), v.add(c, [0, 0, s[2]]), v.add(c, s)]);
}

// The two tetrahedra in the gap between two edge-touching octahedra a and b.
export function tetrasBetween(a, b) {
  const d = v.sub(b, a);
  const axis = [0, 1, 2].find(i => d[i] === 0);
  const shared = sharedVerts(octahedron(a).verts, octahedron(b).verts);
  return [1, -1].map(sign => {
    const n = [0, 0, 0]; n[axis] = sign;
    return tetrahedron([shared[0], shared[1], v.add(a, n), v.add(b, n)]);
  });
}

// Truncated-octahedron (BCC) neighbours: 8 across hexagons, 6 across squares.
export const TO_HEX_NEIGHBOURS = signs3.map(s => v.mul(s, 2));
export const TO_SQUARE_NEIGHBOURS = axes6.map(a => v.mul(a, 4));

// ---------- contact ----------

export function sharedVerts(a, b) {
  const keys = new Set(a.map(v.key));
  return b.filter(p => keys.has(v.key(p)));
}

// Degree of contact from the number of shared vertices (decided grammar):
// 0 none, 1 point, 2 edge, 3+ face.
export function contactType(figA, figB) {
  const n = sharedVerts(figA.verts, figB.verts).length;
  return n === 0 ? 'none' : n === 1 ? 'point' : n === 2 ? 'edge' : 'face';
}

// Split a triangle into 4 (3 corners + centre) for half-size skill tetrahedra.
export function subdivideTriangle([a, b, c]) {
  const ab = v.mid(a, b), bc = v.mid(b, c), ca = v.mid(c, a);
  return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]];
}

// Regular tetrahedron standing on triangle `tri`, apex pointing away from `awayFrom`.
export function tetraOnTriangle(tri, awayFrom) {
  const c = v.centroid(tri);
  const edge = v.len(v.sub(tri[1], tri[0]));
  let n = v.norm(v.cross(v.sub(tri[1], tri[0]), v.sub(tri[2], tri[0])));
  if (v.dot(n, v.sub(c, awayFrom)) < 0) n = v.mul(n, -1);
  return tetrahedron([...tri, v.add(c, v.mul(n, edge * Math.sqrt(2 / 3)))]);
}
