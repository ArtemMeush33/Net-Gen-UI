// The space around the figures (decided, updated 2026-12-13):
//  - the global volume is a HEXAGONAL prism (was a box)
//  - each interface layer is marked by a hexagon ring at its floor. Rings are interactive:
//    hover shows the layer's colour and name, click filters the scene down to that layer
//  - small grey dots = free lattice slots where the structure can still grow
//  - black dots = occupied vertices
//  - projection lines from figures down to the floor, with a small square mark

import * as THREE from 'three';
import { STYLE, track } from './style.js';

// hexagon corners around (cx, cz) with circumradius r, flat side facing +z
export function hexagon(cx, cz, r, y) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = Math.PI / 6 + i * Math.PI / 3;
    return new THREE.Vector3(cx + r * Math.cos(a), y, cz + r * Math.sin(a));
  });
}

// rings: [{ key, label, color, y }]
export function buildSpace({ center, radius, minY, maxY, rings }) {
  const S = STYLE.space;
  const group = new THREE.Group();
  const loop = pts => new THREE.BufferGeometry().setFromPoints([...pts, pts[0]]);
  const grey = () => track(new THREE.LineBasicMaterial({ transparent: true }), 'space.boundsColor', 'space.boundsOpacity');

  // hexagonal prism: top ring + vertical edges (the floor ring is the first layer's ring)
  const bottom = hexagon(center.x, center.z, radius, minY);
  const top = hexagon(center.x, center.z, radius, maxY);
  group.add(new THREE.Line(loop(top), grey()));
  const vert = [];
  bottom.forEach((p, i) => vert.push(p, top[i]));
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(vert), grey()));

  // interactive layer rings
  const ringObjs = rings.map(r => {
    const pts = hexagon(center.x, center.z, radius, r.y);
    const line = new THREE.Line(loop(pts), track(new THREE.LineBasicMaterial({ transparent: true, opacity: S.ringOpacity }), 'space.planeColor'));
    const curve = new THREE.CatmullRomCurve3([...pts], true, 'catmullrom', 0); // tension 0 = straight sides
    const glow = new THREE.Mesh(new THREE.TubeGeometry(curve, 240, S.ringGlow, 6, true),
      track(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95 }), () => STYLE.layerColors[r.key] ?? r.color));
    glow.visible = false;
    const hit = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, S.ringHit, 6, true),
      new THREE.MeshBasicMaterial({ visible: false }));
    // surface: a white 20% hexagon filling the layer, shown while hovered (replaces the old surface dots)
    const shape = new THREE.Shape(pts.map(p => new THREE.Vector2(p.x, -p.z)));
    const surface = new THREE.Mesh(new THREE.ShapeGeometry(shape),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    surface.rotation.x = -Math.PI / 2;
    surface.position.y = r.y;
    surface.visible = false;

    // states: hovered (immediate) -> armed (after a delay: bold coloured line + title) ; active = filter on
    const ring = { ...r, line, glow, hit, surface, hovered: false, armed: false, active: false };
    if (r.key in STYLE.layerColors) Object.defineProperty(ring, 'color', { get: () => STYLE.layerColors[r.key] });
    hit.userData.ring = ring;
    // refresh() sets the goals; update(dt) fades towards them over S.ringFade seconds
    ring.t = 0; ring.goal = 0; ring.f = 0; ring.fGoal = 0;
    const step = (v, goal, dt) => {
      v = dt ? THREE.MathUtils.clamp(v + Math.sign(goal - v) * dt / S.ringFade, 0, 1) : v;
      return Math.abs(goal - v) < 1e-3 ? goal : v;
    };
    ring.refresh = () => {
      ring.goal = ring.armed || ring.active ? 1 : 0;
      ring.fGoal = ring.hovered || ring.armed ? 1 : 0;
      ring.update(0);
    };
    ring.update = dt => {
      ring.t = step(ring.t, ring.goal, dt);
      ring.f = step(ring.f, ring.fGoal, dt);
      const t = ring.t;
      glow.visible = t > 0;
      glow.material.opacity = t * (ring.active ? 1 : 0.85);
      line.material.opacity = S.ringOpacity * (1 - t);
      line.visible = t < 1;
      surface.visible = ring.f > 0;
      surface.material.opacity = ring.f * S.surfaceOpacity;
    };
    group.add(surface, line, glow, hit);
    return ring;
  });

  return { group, rings: ringObjs };
}


// Lattice dots and floor projections for ONE layer, so they hide with that layer.
export function layerMarks({ freeSlots, occupied, drops, minY }) {
  const S = STYLE.space;
  const group = new THREE.Group();
  group.add(points(freeSlots, 'space.freeDot', S.dotSize));
  group.add(points(occupied, 'space.occupiedDot', S.dotSize * 0.9));

  // projections to the floor
  const seg = [];
  const m = S.markSize / 2;
  for (const p of drops) {
    seg.push(p.x, p.y, p.z, p.x, minY, p.z);
    const sq = [[-m, -m], [m, -m], [m, m], [-m, m]];
    for (let i = 0; i < 4; i++) {
      const a = sq[i], b = sq[(i + 1) % 4];
      seg.push(p.x + a[0], minY, p.z + a[1], p.x + b[0], minY, p.z + b[1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
  group.add(new THREE.LineSegments(g, track(new THREE.LineBasicMaterial({ transparent: true }), 'space.projection', 'space.projectionOpacity')));

  return group;
}

function points(list, color, size) {
  const g = new THREE.BufferGeometry().setFromPoints(list);
  return new THREE.Points(g, track(new THREE.PointsMaterial({ size, sizeAttenuation: false }), color));
}
