// Turns a solid (from lattice.js) into a Three.js figure in the decided style:
// edges only, each face its own rounded frame, line weight by order, invisible hit zone.

import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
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

// Figure edges are screen-space lines (2026-12-16): STYLE.weight.orderN pixels wide at any zoom.
const RESOLUTION = new THREE.Vector2(window.innerWidth, window.innerHeight); // shared by every edge material
export function setLineResolution(w, h) { RESOLUTION.set(w, h); }
const lineWidth = order => STYLE.weight[`order${Math.min(order, 3)}`] ?? 2;

function material(order) {
  // one material per figure, so hover/dim can change it independently
  const m = new LineMaterial({ color: STYLE.line, linewidth: lineWidth(order), transparent: true, opacity: 1 });
  m.uniforms.resolution.value = RESOLUTION;
  return m;
}

// Edge object for a figure: every face as a rounded closed frame, drawn as fat line segments.
function makeLines(fig) {
  const { solid, local, inset } = fig;
  const seg = [];
  for (const f of solid.faces) {
    const path = roundedFacePath(f.verts.map(i => local[i]), inset);
    for (let i = 0; i < path.length; i++) {
      const a = path[i], b = path[(i + 1) % path.length];
      seg.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const g = new LineSegmentsGeometry();
  g.setPositions(seg);
  return new LineSegments2(g, fig.material);
}

const FIGURES = [];
// Edit mode: apply the current line widths (STYLE.weight) to every figure, live.
export function rethickenFigures() {
  for (const fig of FIGURES) fig.material.linewidth = lineWidth(fig.order);
}

// fig: { id, type, order, solid, ... }  ->  adds fig.object (THREE.Group positioned at the solid centre)
export function buildFigure(fig) {
  if (fig.solid.kind === 'sphere') return buildSphere(fig);
  const { solid, order } = fig;
  const center = solid.center;
  const local = solid.verts.map(p => v.mul(v.sub(p, center), STYLE.shrink));
  const inset = order === 1 ? STYLE.frame.insetOrder1 : order === 2 ? STYLE.frame.insetOrder2 : STYLE.frame.insetOrder3;

  const group = new THREE.Group();
  group.position.set(...center);
  const mat = material(order);
  fig.local = local; fig.inset = inset; fig.material = mat;
  const lines = makeLines(fig);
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
// Skill sphere (2026-12-16): white glass ball, an outline circle that always faces the camera
// (the sphere's silhouette) and an equator, both as screen-space lines like the solids.
const SPHERES = [];
function circle(r, n = 64) {
  const seg = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2;
    seg.push(Math.cos(a) * r, Math.sin(a) * r, 0, Math.cos(b) * r, Math.sin(b) * r, 0);
  }
  const g = new LineSegmentsGeometry();
  g.setPositions(seg);
  return g;
}
function buildSphere(fig) {
  const R = fig.radius;
  const group = new THREE.Group();
  group.position.set(...fig.solid.center);
  const mat = material(fig.order);
  fig.material = mat;
  const outline = new LineSegments2(circle(R), mat);     // turned to the camera every frame (faceCamera)
  const equator = new LineSegments2(circle(R), mat);
  equator.rotation.x = Math.PI / 2;
  const lines = new THREE.Group();
  lines.add(outline, equator);
  const fillMat = new THREE.MeshBasicMaterial({ color: STYLE.faceFill.color, opacity: STYLE.faceFill.opacity, transparent: true, depthWrite: false });
  const fill = new THREE.Mesh(new THREE.SphereGeometry(R * 0.995, 32, 20), fillMat);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(R * 1.15, 16, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hit.userData.figure = fig;
  group.add(fill, lines, hit);
  Object.assign(fig, { object: group, lines, fillMaterial: fillMat, hit, outline });
  fig.base = new THREE.Vector3(...fig.solid.center);
  fig.target = fig.base.clone();
  FIGURES.push(fig);
  SPHERES.push(fig);
  return group;
}
// Potential spheres in the skills layer: only an equator circle on each free grid cell (2026-12-16)
export function buildGhostCircles(centres, R) {
  const seg = [];
  for (const [x, y, z] of centres) for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2, b = (i + 1) / 48 * Math.PI * 2;
    seg.push(x + Math.cos(a) * R, y, z + Math.sin(a) * R, x + Math.cos(b) * R, y, z + Math.sin(b) * R);
  }
  const g = new LineSegmentsGeometry();
  g.setPositions(seg);
  const m = new LineMaterial({ color: STYLE.line, linewidth: STYLE.skill.ghostWidth, transparent: true, opacity: STYLE.skill.ghostOpacity });
  m.uniforms.resolution.value = RESOLUTION;
  return new LineSegments2(g, m);
}
// keep every sphere outline facing the camera (call before each render)
export function faceCamera(camera) {
  for (const s of SPHERES) s.outline.quaternion.copy(camera.quaternion);
}

export function transformSolid(solid, scale, offset) {
  const t = p => v.add(v.mul(p, scale), offset);
  return { ...solid, center: t(solid.center), verts: solid.verts.map(t) };
}
