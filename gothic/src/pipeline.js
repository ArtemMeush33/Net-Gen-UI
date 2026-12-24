// Data as light: it enters through the input windows, passes the filters one by one, and leaves at the back.
// Every filter makes the light more ordered. Some of it is removed, some is sent back by the check and runs again.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { arch } from './nave.js';

const L = CONFIG.light, F = CONFIG.filter, I = CONFIG.inputs;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Outline of a window with a pointed top, in its own plane
export function pointed(cx, half, bottom, spring, top) {
  return [new THREE.Vector2(cx - half, bottom), ...arch(V(cx - half, spring, 0), V(cx + half, spring, 0), top - spring).map(p => new THREE.Vector2(p.x, p.y)), new THREE.Vector2(cx + half, bottom)];
}
export const filterOutline = () => pointed(0, F.half, F.bottom, F.spring, F.top);

export function layoutInputs(inputs, z) {
  return inputs.map((data, i) => {
    const x = (i - (inputs.length - 1) / 2) * I.spread;
    return { id: data.id, kind: 'input', data, x, z, outline: pointed(x, I.width / 2, I.bottom, I.top - I.width * 0.85, I.top) };
  });
}

// Abstract standing figure for the person who checks the data
export function figure(x, z) {
  const out = [], add = pts => pts.forEach((p, i) => { if (i) out.push(pts[i - 1], p); });
  const ring = (y, r) => add(Array.from({ length: 13 }, (_, i) => V(x + Math.cos(i * Math.PI / 6) * r, y, z + Math.sin(i * Math.PI / 6) * r)));
  const body = [[0, 0.3], [1.15, 0.2], [1.45, 0.3], [1.62, 0.08]];
  body.forEach(([y, r]) => ring(y, r));
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; add(body.map(([y, r]) => V(x + Math.cos(a) * r, y, z + Math.sin(a) * r))); }
  for (const flat of [true, false]) add(Array.from({ length: 17 }, (_, i) => { const a = i * Math.PI / 8; return V(x + (flat ? Math.cos(a) * 0.17 : 0), 1.82 + Math.sin(a) * 0.2, z + (flat ? 0 : Math.cos(a) * 0.17)); }));
  return out;
}

function softDot() { // round, soft point of light
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.width = canvas.height = 64;
  const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, '#fff'); fade.addColorStop(0.35, 'rgba(255,255,255,.75)'); fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fade; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export class LightFlow {
  constructor({ inputs, planes, loopFrom, loopTo, end, color }) {
    Object.assign(this, { planes, loopFrom, loopTo, end });
    this.raw = new THREE.Color(CONFIG.ink); this.clean = new THREE.Color(color);
    const random = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }; // same light every time
    this.bits = inputs.flatMap((input, k) => Array.from({ length: L.particles }, (_, i) => {
      const n = k * 1000 + i, angle = random(n) * Math.PI * 2, r = Math.sqrt(random(n + 0.3));
      const fate = random(n + 0.6); // most light passes; some is removed on the way; some goes round again
      return { x: input.x, start: input.z, dx: Math.cos(angle) * r, dy: Math.sin(angle) * r, offset: i / L.particles + random(n + 0.9) * 0.01,
        stop: fate < 0.24 ? Math.floor(random(n + 0.4) * (planes.length - 1)) : -1, again: fate > 0.8 };
    }));
    const count = this.bits.length;
    this.position = new Float32Array(count * 3); this.tint = new Float32Array(count * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.position, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.tint, 3));
    this.material = new THREE.PointsMaterial({ size: L.size, vertexColors: true, map: softDot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.object = new THREE.Points(geometry, this.material);
    this.object.frustumCulled = false;
  }

  update(time) {
    const c = new THREE.Color(), { planes, end } = this;
    this.bits.forEach((b, i) => {
      const straight = b.start - end, loop = b.again ? 2 * (planes[this.loopTo] - planes[this.loopFrom]) : 0;
      // Every bit moves at the same speed, so bits that run again need more time
      let way = ((time * L.speed + b.offset) * straight) % (straight + loop), back = false, z;
      const check = b.start - planes[this.loopFrom], half = loop / 2;
      if (!b.again || way < check) z = b.start - way;
      else if (way < check + half) { z = planes[this.loopFrom] + (way - check); back = true; }
      else z = b.start - (way - loop);
      const passed = planes.filter(p => z < p).length / planes.length;
      const gone = b.stop >= 0 && z < planes[b.stop];
      const spread = THREE.MathUtils.lerp(L.messy, L.clean, passed);
      let y = L.y;
      if (back) { // dip under the beams on the way to the first filter
        const t = (way - check) / half;
        y = THREE.MathUtils.lerp(L.y, L.loopY, Math.min(1, Math.min(t, 1 - t) * 6));
      }
      this.position.set([b.x + b.dx * (back ? 0.12 : spread), y + b.dy * (back ? 0.12 : spread), z], i * 3);
      c.copy(this.raw).lerp(this.clean, back ? 0.5 : passed).multiplyScalar(gone ? 0 : 1);
      this.tint.set([c.r, c.g, c.b], i * 3);
    });
    this.object.geometry.attributes.position.needsUpdate = true;
    this.object.geometry.attributes.color.needsUpdate = true;
  }
}
