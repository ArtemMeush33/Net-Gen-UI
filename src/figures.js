// Turns a solid (from lattice.js) into a Three.js figure in the decided style:
// edges only, each face its own rounded frame, line weight by order, invisible hit zone.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { v } from './lattice.js';
import { STYLE } from './style.js';

// Straight-segment curve through points (exact, unlike Catmull-Rom).
export class Polyline extends THREE.Curve {
  constructor(points, closed = true) {
    super();
    this.pts = closed ? [...points, points[0]] : points;
    this.cum = [0];
    for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1] + this.pts[i].distanceTo(this.pts[i - 1]));
    this.total = this.cum[this.cum.length - 1];
  }
  getPoint(t, target = new THREE.Vector3()) {
    const d = t * this.total;
    let i = 1;
    while (i < this.cum.length - 1 && this.cum[i] < d) i++;
    const a = this.pts[i - 1], b = this.pts[i];
    const seg = this.cum[i] - this.cum[i - 1] || 1;
    return target.copy(a).lerp(b, (d - this.cum[i - 1]) / seg);
  }
}

// Closed rounded-corner path for one face (local coordinates).
export function roundedFacePath(pts, inset, cornerRadius = STYLE.frame.cornerRadius) {
  const c = v.centroid(pts);
  const p = pts.map(q => v.add(q, v.mul(v.norm(v.sub(c, q)), inset)));
  const out = [];
  const n = p.length;
  for (let i = 0; i < n; i++) {
    const prev = p[(i - 1 + n) % n], cur = p[i], next = p[(i + 1) % n];
    const lp = v.len(v.sub(prev, cur)), ln = v.len(v.sub(next, cur));
    const r = cornerRadius * Math.min(lp, ln);
    const a = v.add(cur, v.mul(v.norm(v.sub(prev, cur)), r));
    const b = v.add(cur, v.mul(v.norm(v.sub(next, cur)), r));
    for (let s = 0; s <= STYLE.frame.cornerSteps; s++) {
      const t = s / STYLE.frame.cornerSteps;
      // quadratic Bezier a -> cur -> b
      const q = v.add(v.add(v.mul(a, (1 - t) ** 2), v.mul(cur, 2 * (1 - t) * t)), v.mul(b, t * t));
      out.push(new THREE.Vector3(...q));
    }
  }
  return out;
}

function material(order) {
  // one material per figure, so hover/dim can change it independently
  return order === 3
    ? new THREE.LineBasicMaterial({ color: STYLE.line, transparent: true, opacity: 1 })
    : new THREE.MeshBasicMaterial({ color: STYLE.line, transparent: true, opacity: 1 });
}

// fig: { id, type, order, solid, ... }  ->  adds fig.object (THREE.Group positioned at the solid centre)
export function buildFigure(fig) {
  const { solid, order } = fig;
  const center = solid.center;
  const local = solid.verts.map(p => v.mul(v.sub(p, center), STYLE.shrink));
  const inset = order === 1 ? STYLE.frame.insetOrder1 : order === 2 ? STYLE.frame.insetOrder2 : STYLE.frame.insetOrder3;
  const radius = order === 1 ? STYLE.weight.order1 : order === 2 ? STYLE.weight.order2 : STYLE.weight.order3;

  const group = new THREE.Group();
  group.position.set(...center);
  const mat = material(order);
  let lines;

  if (radius > 0) {
    const geos = solid.faces.map(f => {
      const path = roundedFacePath(f.verts.map(i => local[i]), inset);
      return new THREE.TubeGeometry(new Polyline(path), path.length * 2, radius, STYLE.frame.tubeRadial, true);
    });
    lines = new THREE.Mesh(mergeGeometries(geos), mat);
  } else {
    const seg = [];
    for (const f of solid.faces) {
      const path = roundedFacePath(f.verts.map(i => local[i]), inset);
      for (let i = 0; i < path.length; i++) {
        const a = path[i], b = path[(i + 1) % path.length];
        seg.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    lines = new THREE.LineSegments(g, mat);
  }
  // white face fill (2026-12-13: Artem asked for 40% white surfaces on every 3D object)
  const fillTri = [];
  for (const f of solid.faces) {
    for (let i = 1; i < f.verts.length - 1; i++) {
      for (const k of [f.verts[0], f.verts[i], f.verts[i + 1]]) fillTri.push(...local[k]);
    }
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(fillTri, 3));
  const fillMat = new THREE.MeshBasicMaterial({ color: STYLE.faceFill.color, transparent: true, opacity: STYLE.faceFill.opacity, depthWrite: false, side: THREE.DoubleSide });
  const fill = new THREE.Mesh(fg, fillMat);
  group.add(fill, lines);
  fig.fillMaterial = fillMat;

  // Invisible hit zone (decided): the solid body itself, slightly enlarged,
  // so the user does not have to hit a thin line. Small figures get a bigger zone.
  const hitScale = order === 3 ? 1.5 : 1.05;
  const tri = [];
  for (const f of solid.faces) {
    for (let i = 1; i < f.verts.length - 1; i++) {
      for (const k of [f.verts[0], f.verts[i], f.verts[i + 1]]) tri.push(...v.mul(local[k], hitScale));
    }
  }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
  const hit = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
  hit.userData.figure = fig;
  group.add(hit);

  fig.object = group;
  fig.lines = lines;
  fig.material = mat;
  fig.hit = hit;
  fig.base = new THREE.Vector3(...center);
  fig.target = fig.base.clone();
  return group;
}

// Move a solid: scale around the origin, then offset (used to fit organisms into layers).
export function transformSolid(solid, scale, offset) {
  const t = p => v.add(v.mul(p, scale), offset);
  return { ...solid, center: t(solid.center), verts: solid.verts.map(t) };
}
