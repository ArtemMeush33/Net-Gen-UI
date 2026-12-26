// Nine arrangements of the same elements: 8 columns (project parts), 3 windows (data inputs), 1 rose (overview).
// Only the arrangement changes. The front looks towards +z; y = 0 is the floor. "frame" lines are arches, ribs and the foundation.
import { Composition, V, N, SIZE, INPUTS, angle, around, ring, arch, bend } from './kit.js';

const parts = Array.from({ length: N }, (_, i) => i);
const FRONT = -Math.PI / 2, BAY = Math.PI * 2 / N;
const polygon = (r, y, turn = 0.5) => [...parts, 0].map(i => around(r, angle(i, turn), y));

// 1. Nave: two rows, rose and windows in the front
function nave() {
  const C = new Composition('Two rows of columns. The rose and the windows are the front; light goes straight to the back.');
  const w = 1.35, h = 2.9, z = k => 2.25 - k * 1.5;
  const row = i => i < 4 ? [w, z(i)] : [-w, z(7 - i)]; // clockwise, like the rose
  parts.forEach(i => { const [x, d] = row(i); C.column(i, V(x, 0, d), V(x, h, d)); });
  for (let k = 0; k < 4; k++) {
    C.frame(arch(V(-w, h, z(k)), V(w, h, z(k))));
    if (k < 3) for (const x of [-w, w]) C.frame(arch(V(x, h, z(k)), V(x, h, z(k + 1))));
  }
  const top = h + w * Math.sqrt(3), e = 0.35;
  C.frame([V(0, top, z(0)), V(0, top, z(3))], [V(-w - e, 0, z(0) + e), V(w + e, 0, z(0) + e), V(w + e, 0, z(3) - e), V(-w - e, 0, z(3) - e), V(-w - e, 0, z(0) + e)]);
  C.rose(V(0, h + 0.95, z(0)), 1.02);
  INPUTS.forEach((_, k) => C.window(k, V((k - 1) * 0.82, 0.25, z(0)), 0.66, 2.3));
  return C.threads();
}

// 2. Crown: a circle of columns carries the rose as a roof
function crown() {
  const C = new Composition('A circle of columns carries the rose as a roof. Each column stands under its own part of the rose.');
  const r = 2.2, h = 2.7, y = 4.3, R = 1.25;
  parts.forEach(i => {
    const a = angle(i, 0.5), top = around(r, a, h);
    C.column(i, around(r, a), top);
    C.frame(bend(top, around(r * 0.95, a, y - 0.1), around(R, a, y)), arch(top, around(r, angle(i + 1, 0.5), h)));
  });
  C.frame(polygon(r + 0.35, 0));
  C.rose(V(0, y, 0), R, { flat: true, turn: 0.5 });
  INPUTS.forEach((_, k) => { const a = FRONT + (k - 1) * BAY; C.window(k, around(r * Math.cos(BAY / 2), a, 0.2), 0.95, 2.3, a); });
  return C.threads();
}

// 3. Plan: the rose is the floor, columns rise from it
function plan() {
  const C = new Composition('The rose is the floor plan. Columns rise from it; the more components a part has, the higher its column.');
  const R = 2.15, max = Math.max(...SIZE);
  C.rose(V(0, 0, 0), R, { flat: true, turn: 0.5 });
  parts.forEach(i => { const a = angle(i, 0.5), p = around(R + 0.2, a); C.column(i, p, p.clone().setY(0.9 + 3.3 * SIZE[i] / max)); });
  C.frame(polygon(R + 0.55, 0));
  INPUTS.forEach((_, k) => { const a = FRONT + (k - 1) * Math.PI * 2 / 3; C.window(k, around(0.42, a), 1.3, 3.4, a); });
  return C.threads();
}

// 4. Apse: a half circle of columns behind the rose
function apse() {
  const C = new Composition('Columns stand in a half circle and hold the rose in front of them. Everything is visible from one side.');
  const r = 2.4, h = 3.0, z = 0.95, a = i => Math.PI * (1 - i / 7), key = V(0, 4.75, z);
  const at = (i, y) => around(r, a((i + 4) % 8), y).add(V(0, 0, z)); // the first part stands at the back, in the middle
  const slot = i => around(r, a(i), h).add(V(0, 0, z));
  parts.forEach(i => {
    C.column(i, at(i, 0), at(i, h));
    const top = at(i, h);
    C.frame(bend(top, top.clone().lerp(key, 0.35).setY(4.7), key));
    if (i < 7) C.frame(arch(slot(i), slot(i + 1)));
  });
  const base = Array.from({ length: 33 }, (_, i) => around(r + 0.35, Math.PI * (1 - i / 32)).add(V(0, 0, z)));
  C.frame([...base, V(r + 0.35, 0, z + 0.7), V(-r - 0.35, 0, z + 0.7), base[0]]);
  C.rose(V(0, 3.1, z), 1.3);
  INPUTS.forEach((_, k) => { const b = Math.PI / 2 - (k - 1) * Math.PI / 7; C.window(k, around(r * Math.cos(Math.PI / 14), b, 0.2).add(V(0, 0, z)), 0.8, 2.4, b); });
  return C.threads();
}

// 5. Cross: three arms bring data in, the front arm lets it out
function cross() {
  const C = new Composition('Four arms meet under the rose. Three arms bring data in, the open front arm lets the result out.');
  const l = 2.45, w = 0.85, h = 2.3, y = 4.2, R = 1.15;
  parts.forEach(i => {
    const arm = Math.floor(((i + 1) % 8) / 2), a = Math.PI / 2 - arm * Math.PI / 2, s = i % 2 ? -1 : 1; // two columns at the end of each arm
    const p = around(l, a).add(around(w, a - Math.PI / 2 * s));
    C.column(i, p, p.clone().setY(h));
  });
  const plan = [];
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 2 - k * Math.PI / 2, s = around(w, a - Math.PI / 2), e = around(l, a);
    const L = e.clone().sub(s).setY(h), Rr = e.clone().add(s).setY(h), tip = e.clone().setY(h + w * Math.sqrt(3));
    C.frame(arch(L, Rr), bend(tip, around(l * 0.5, a, tip.y), around(R, a, y)));
    const o = 0.3, so = around(w + o, a - Math.PI / 2), eo = around(l + o, a);
    plan.push(around(w + o, a).sub(so), eo.clone().sub(so), eo.clone().add(so));
    if (k !== 2) C.window([1, 2, null, 0][k], e.clone().setY(0.2), 1.15, 2.9, a);
  }
  C.frame([...plan, plan[0]]);
  C.rose(V(0, y, 0), R, { flat: true });
  return C.threads();
}

// 6. Spire: columns lean together and meet in one point
function spire() {
  const C = new Composition('All columns lean together and meet in one point. The rose hangs inside, on the axis.');
  const r = 2.3, tip = V(0, 5.9, 0), b = 1.15;
  parts.forEach(i => { C.column(i, around(r, angle(i, 0.5)), tip); C.tops[i] = around(r, angle(i, 0.5)).lerp(tip, 0.42); });
  C.frame(polygon(r + 0.35, 0), polygon(r * (1 - b / 5.9), b));
  C.rose(V(0, 2.45, 0), 1.0);
  INPUTS.forEach((_, k) => { const a = FRONT + (k - 1) * Math.PI / 2; C.window(k, around(r * 0.9, a), 0.85, 1.35, a); });
  return C.threads();
}

// 7. Spiral: columns climb around the rose
function spiral() {
  const C = new Composition('Columns climb around the rose like a staircase. Their height gives the order of the parts.');
  const r = 2.3, h = u => 0.9 + u * 0.5, a0 = FRONT + BAY / 2;
  parts.forEach(i => { const p = around(r, a0 + i * BAY); C.column(i, p, p.clone().setY(h(i))); });
  C.frame(Array.from({ length: 85 }, (_, k) => { const u = k / 84 * 7; return around(r, a0 + u * BAY, h(u)); }), ring(r + 0.35));
  C.rose(V(0, 3.2, 0), 1.2);
  INPUTS.forEach((_, k) => { const a = FRONT + (k - 1) * Math.PI * 2 / 3; C.window(k, around(0.3, a), 0.9, 1.75, a); });
  return C.threads();
}

// 8. Fan: one trunk opens into the rose
function fanVault() {
  const C = new Composition('All columns start as one trunk in the centre and open like a tree into the rose.');
  const y = 4.3, R = 2.1;
  parts.forEach(i => {
    const a = angle(i, 0.5), k = around(0.26, a, 1.5);
    C.column(i, around(0.26, a), k, ...bend(k, around(0.34, a, 3.6), around(R, a, y), 14).slice(1));
  });
  C.frame(ring(R + 0.35));
  C.rose(V(0, y, 0), R, { flat: true, turn: 0.5 });
  INPUTS.forEach((_, k) => { const a = FRONT + (k - 1) * Math.PI * 2 / 3; C.window(k, around(1.75, a), 1.05, 2.3, a); });
  return C.threads();
}

// 9. Tower: three storeys, one per kind of element
function tower() {
  const C = new Composition('Three storeys, read from bottom to top: data comes in, the project works, the rose shows the whole.');
  const r = 1.75, y1 = 1.75, y2 = 3.5;
  INPUTS.forEach((_, k) => { const a = FRONT + (k - 1) * Math.PI * 2 / 3; C.window(k, around(0.75, a), 1.35, 1.65, a); });
  parts.forEach(i => { const a = angle(i, 0.5); C.column(i, around(r, a, y1), around(r, a, y2)); });
  C.frame(polygon(r + 0.7, 0), polygon(r + 0.2, y1), polygon(r + 0.2, y2));
  C.rose(V(0, y2 + 1.25, 0), 1.2);
  return C.threads();
}

export const TEXT = { all: 'Nine compositions', one: i => `Composition ${i + 1}`, number: i => String(i + 1), intro: 'The same 8 columns, 3 windows and rose, arranged in nine ways. Click a square to look closer.' };
export const VIEW = { overview: [0.06, 1.35, 1], closeUp: [0.55, 0.36, 1] }; // camera directions
export const BUILDERS = [nave, crown, plan, apse, cross, spire, spiral, fanVault, tower];
