// Shared parts of the nine compositions. Every element is one line: a column is one line with a square foot,
// a window is one pointed outline, the rose is a ring of eight pointed outlines.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export const CONFIG = {
  spacing: 8.4,                 // distance between compositions on the 3x3 grid
  ink: '#ffffff',
  // Highlight colours, one per part, the same as in the Cathedral
  partColors: ['#f2b632', '#ee7f45', '#ea5166', '#b268d6', '#5f86f2', '#3fb0e0', '#38b98f', '#a3c644'],
  width: { column: 2.2, window: 1.7, rose: 1.7, module: 1.5, flow: 1.4, frame: 1 },       // line widths in pixels
  opacity: { column: 0.95, window: 0.9, rose: 0.9, module: 0.8, flow: 0.6, frame: 0.42 }, // frame = arches, ribs, foundation
  moduleFill: 0.07,             // faint glass of a processing module
  dim: 0.13,                    // everything that is not selected
  foot: 0.11,                   // half of the square foot of a column
  roseCore: 0.24,               // centre circle, share of the rose radius
};

const data = await fetch(new URL('../data/tracery.json', import.meta.url)).then(r => r.json());
export const PARTS = data.parts;
export const INPUTS = data.inputs;
export const STEPS = data.pipelines[0].steps; // processing modules, in order
export const SIZE = PARTS.map(p => data.components.filter(c => c.part === p.id).length); // components in each part
export const N = PARTS.length;

export const TAU = Math.PI * 2;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const UP = V(0, 1, 0);
// Angle of part i, clockwise from the top (or from the back, when seen from above). turn = 0.5 leaves an open bay in the front
export const angle = (i, turn = 0) => Math.PI / 2 - (i + turn) * TAU / N;
export const around = (r, a, y = 0) => V(Math.cos(a) * r, y, -Math.sin(a) * r);
export const ring = (r, y = 0, n = 64) => Array.from({ length: n + 1 }, (_, i) => around(r, i / n * TAU, y));

// Pointed arch between two points at the same height
export function arch(a, b, rise = a.distanceTo(b) * 0.866, n = 12) {
  return Array.from({ length: n * 2 + 1 }, (_, i) => {
    const t = Math.PI / 3 * (i <= n ? i / n : 2 - i / n), x = 1 - Math.cos(t);
    return a.clone().lerp(b, i <= n ? x : 1 - x).setY(a.y + rise * Math.sin(t) / Math.sin(Math.PI / 3));
  });
}
export const bend = (a, mid, b, n = 20) => new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(n);

const materials = new Set();
export function setLines(w, h, scale) { materials.forEach(m => { m.resolution.set(w, h); m.linewidth = m.userData.width * scale; }); }

export class Composition {
  constructor(idea) { Object.assign(this, { idea, group: new THREE.Group(), elements: [], tops: [], petals: [] }); }

  // lines: a list of point lists. part = index of the project part the element belongs to
  add(kind, lines, { part = null, data = null, hit = null, opacity = CONFIG.opacity[kind] } = {}) {
    const seg = lines.flatMap(p => p.slice(1).flatMap((q, i) => [...p[i].toArray(), ...q.toArray()]));
    const material = new LineMaterial({ color: CONFIG.ink, linewidth: CONFIG.width[kind], transparent: true, opacity, depthWrite: false });
    material.userData.width = CONFIG.width[kind];
    materials.add(material);
    const line = new LineSegments2(new LineSegmentsGeometry().setPositions(seg), material);
    this.group.add(line);
    const el = { kind, part, data, material, base: opacity, composition: this, line };
    if (hit) {
      el.hit = new THREE.Mesh(hit, new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }));
      el.hit.userData.el = el;
      this.group.add(el.hit);
    }
    this.elements.push(el);
    return el;
  }

  frame(...lines) { return this.add('frame', lines); }

  // Column i stands for project part i
  column(i, ...pts) {
    const f = CONFIG.foot, p = pts[0];
    const foot = [[-f, -f], [f, -f], [f, f], [-f, f], [-f, -f]].map(([x, z]) => V(p.x + x, p.y, p.z + z));
    this.tops[i] = pts.at(-1);
    const curve = new THREE.CurvePath();
    pts.slice(1).forEach((q, k) => curve.add(new THREE.LineCurve3(pts[k], q)));
    return this.add('column', [foot, pts], { part: i, data: PARTS[i], hit: new THREE.TubeGeometry(curve, 24, 0.17, 5) });
  }

  // Window k is one data input. It faces the direction `a` (angle around the vertical axis; -90 degrees = front)
  window(k, center, w, h, a) { const o = this.outline(center, w, h, a); return this.add('window', [o], { data: INPUTS[k], hit: fan(o) }); }

  // Processing module k: a pane across the way of the data. With a depth it is a volume, so modules can overlap
  module(k, center, w, h, { a = -Math.PI / 2, depth = 0 } = {}) {
    const back = around(depth / 2, a), panes = (depth ? [1, -1] : [0]).map(s => this.outline(center.clone().addScaledVector(back, s), w, h, a));
    const n = panes[0].length, joints = depth ? [0, 1, Math.floor((n - 1) / 2), n - 3, n - 2].map(i => [panes[0][i], panes[1][i]]) : [];
    const el = this.add('module', [...panes, ...joints], { data: STEPS[k], hit: fan(panes[0]) });
    el.fill = new THREE.MeshBasicMaterial({ color: CONFIG.ink, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    panes.forEach(o => this.group.add(new THREE.Mesh(fan(o), el.fill)));
    return el;
  }

  // The way of the data
  flow(...lines) { return this.add('flow', lines); }

  outline(center, w, h, a = -Math.PI / 2) {
    const side = around(w / 2, a + Math.PI / 2), left = center.clone().sub(side), right = center.clone().add(side), rise = w * 0.866;
    const spring = left.y + h - rise, up = p => p.clone().setY(spring);
    return [left, ...arch(up(left), up(right), rise), right, left];
  }

  // The rose. u and v are the directions "right" and "up" on its own plane
  rose(center, R, { flat = false, turn = 0 } = {}) {
    const u = V(1, 0, 0), v = flat ? V(0, 0, -1) : V(0, 1, 0);
    const at = (r, a) => center.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r);
    const circle = r => Array.from({ length: 65 }, (_, i) => at(r, i / 64 * TAU));
    const r0 = R * CONFIG.roseCore, r1 = R * 0.95, spring = r0 + (r1 - r0) * 0.6, half = Math.PI / N, gap = R * 0.022;
    this.add('rose', [circle(R), circle(r0 * 0.8)], { data: { name: 'Rose window', description: 'The whole project at a glance.' } });
    PARTS.forEach((part, i) => {
      const a = angle(i, turn), side = [];
      for (let k = 0; k <= 4; k++) { const r = r0 + (spring - r0) * k / 4; side.push([half - gap / r, r]); }
      for (let k = 1; k <= 10; k++) { const t = Math.PI / 3 * k / 10, r = spring + (r1 - spring) * Math.sin(t) / 0.866; side.push([(half - gap / r) * Math.max(0, 2 * Math.cos(t) - 1), r]); }
      const outline = [...side.map(([w, r]) => at(r, a + w)), ...side.slice(0, -1).reverse().map(([w, r]) => at(r, a - w)), at(r0, a), side.map(([w, r]) => at(r, a + w))[0]];
      this.petals[i] = at((r0 + r1) / 2, a);
      this.add('rose', [outline], { part: i, data: part, hit: fan(outline) });
    });
  }

  // Hidden thread from each column to its window in the rose. It appears when the part is selected
  threads() { this.tops.forEach((p, i) => { this.add('frame', [[p, this.petals[i]]], { part: i, opacity: 0 }).thread = true; }); return this; }
}

function fan(outline) { // flat hit area inside a closed outline
  const c = outline.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(outline.length), pos = [];
  for (let i = 1; i < outline.length; i++) pos.push(...c.toArray(), ...outline[i - 1].toArray(), ...outline[i].toArray());
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
}
