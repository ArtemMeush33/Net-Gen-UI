// Lines between figures of different organisms (decided: smooth arcs).
// Line complexity carries meaning and is added gradually (decided):
//   solid = relation, dashed = weaker / indirect, arrow = direction, double = two-way.

import * as THREE from 'three';
import { STYLE, track, getPath } from './style.js';

const UP = new THREE.Vector3(0, 1, 0);
const SEG = 40;

export class Link {
  // from / to: functions returning a THREE.Vector3 world position
  // colorKey: STYLE path of the link's colour (kept live); color: a fixed colour instead
  constructor({ from, to, kind = 'solid', arrow = false, double = false, color = null, colorKey = 'link.color', meta = {}, tracked = true }) {
    Object.assign(this, { from, to, kind, arrow, double, fixedColor: color, colorKey, meta });
    const live = m => (tracked ? track(m, () => this.currentColor ?? this.color) : m); // short-lived links (pulses) stay out of the registry
    this.group = new THREE.Group();
    this.curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
    this.lines = [];
    const n = double ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 3), 3));
      const mat = kind === 'dashed'
        ? new THREE.LineDashedMaterial({ color: this.color, transparent: true, opacity: STYLE.link.opacity, dashSize: STYLE.link.dash, gapSize: STYLE.link.gap })
        : new THREE.LineBasicMaterial({ color: this.color, transparent: true, opacity: STYLE.link.opacity });
      live(mat);
      const line = new THREE.Line(g, mat);
      line.frustumCulled = false;
      this.lines.push(line);
      this.group.add(line);
    }
    if (arrow) {
      const s = STYLE.link.arrowSize;
      this.arrowMesh = new THREE.Mesh(new THREE.ConeGeometry(s * 0.45, s, 10), live(new THREE.MeshBasicMaterial({ color: this.color, transparent: true, opacity: STYLE.link.opacity })));
      this.group.add(this.arrowMesh);
    }
    this.update();
  }

  update() {
    const a = this.from(), b = this.to();
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const d = b.clone().sub(a);
    const len = d.length();
    d.normalize();
    let side = UP.clone().sub(d.clone().multiplyScalar(UP.dot(d)));
    if (side.length() < 0.3) { // mostly vertical link: bow outwards, away from the scene axis
      side = new THREE.Vector3(mid.x, 0, mid.z);
      if (side.length() < 1e-3) side.set(1, 0, 0);
    }
    side.normalize();
    const ctrl = mid.clone().add(side.multiplyScalar(len * STYLE.link.arcLift));
    this.curve.v0.copy(a); this.curve.v1.copy(ctrl); this.curve.v2.copy(b);

    const perp = new THREE.Vector3().crossVectors(d, side).normalize().multiplyScalar(STYLE.link.doubleOffset / 2);
    this.lines.forEach((line, i) => {
      const off = this.double ? perp.clone().multiplyScalar(i === 0 ? 1 : -1) : new THREE.Vector3();
      const pos = line.geometry.attributes.position;
      const p = new THREE.Vector3();
      for (let k = 0; k <= SEG; k++) {
        this.curve.getPoint(k / SEG, p).add(off);
        pos.setXYZ(k, p.x, p.y, p.z);
      }
      pos.needsUpdate = true;
      line.geometry.computeBoundingSphere();
      if (this.kind === 'dashed') line.computeLineDistances();
    });
    if (this.arrowMesh) {
      const t = 0.62;
      this.arrowMesh.position.copy(this.curve.getPoint(t));
      this.arrowMesh.quaternion.setFromUnitVectors(UP, this.curve.getTangent(t).normalize());
    }
  }

  get color() { return this.fixedColor ?? getPath(STYLE, this.colorKey); }

  // null = back to the link's own colour
  setColor(hex) {
    this.currentColor = hex;
    const c = hex ?? this.color;
    this.lines.forEach(l => l.material.color.setHex(c));
    if (this.arrowMesh) this.arrowMesh.material.color.setHex(c);
  }

  setOpacity(o) {
    this.lines.forEach(l => { l.material.opacity = o; });
    if (this.arrowMesh) this.arrowMesh.material.opacity = o;
  }
}

// Hairline threads between shared contact vertices (decided). Positions are recomputed
// from the figures' current positions, so they stretch when an organism spreads apart.
export class Threads {
  constructor(pairs) {
    // pairs: [{ a: fig, b: fig, la: Vector3 (local in a), lb: Vector3 (local in b) }]
    this.pairs = pairs;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Math.max(1, pairs.length) * 6), 3));
    this.object = new THREE.LineSegments(g, track(new THREE.LineBasicMaterial({ transparent: true }), 'thread.color', 'thread.opacity'));
    this.object.frustumCulled = false;
    this.update();
  }
  update() {
    const pos = this.object.geometry.attributes.position;
    this.pairs.forEach((p, i) => {
      const A = p.a.object.position.clone().add(p.la);
      const B = p.b.object.position.clone().add(p.lb);
      pos.setXYZ(i * 2, A.x, A.y, A.z);
      pos.setXYZ(i * 2 + 1, B.x, B.y, B.z);
    });
    pos.needsUpdate = true;
  }
}

// A short-lived pulse travelling along a link (activity log event).
export class Pulse {
  constructor(link, color = 0xff6a00) {
    this.link = link;
    this.t = 0;
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), new THREE.MeshBasicMaterial({ color }));
  }
  step(dt) {
    this.t += dt / 1.6;
    this.link.curve.getPoint(Math.min(this.t, 1), this.mesh.position);
    return this.t < 1.15;
  }
}
