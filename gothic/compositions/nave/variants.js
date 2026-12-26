// Study 2: nine variants of composition 1 (nave). Always the same rule: all data inputs are in one front surface,
// and the data goes in one direction, from the front (+z) to the back, through one processing module after another.
import { Composition, V, INPUTS, STEPS, around, arch, bend, ring } from '../kit.js';

const W = 1.35, H = 2.9, Y = 1.15;                  // half width, column height, height of the data line
const ROWS = [3.1, 1.1, -0.9, -2.9], FRONT = ROWS[0], BACK = ROWS[3];
const MODULES = [1.95, 0.6, -0.75, -2.1];           // places of the four modules
const EXIT = BACK - 0.9;

// Columns in pairs, clockwise like the rose: 0-3 on the right from front to back, 4-7 on the left from back to front
function skeleton(C, { w = () => W, h = H, rise = Math.sqrt(3), floor = true } = {}) {
  ROWS.forEach((z, k) => {
    const x = w(k);
    C.column(k, V(x, 0, z), V(x, h, z)); C.column(7 - k, V(-x, 0, z), V(-x, h, z));
    C.frame(arch(V(-x, h, z), V(x, h, z), x * rise));
    if (k < 3) for (const s of [-1, 1]) C.frame(arch(V(s * x, h, z), V(s * w(k + 1), h, ROWS[k + 1]), 1.1));
  });
  C.frame([V(0, h + w(0) * rise, FRONT), V(0, h + w(3) * rise, BACK)]);
  if (floor) outline(C, [[w(0) + 0.35, FRONT + 0.35], [w(3) + 0.35, BACK - 0.35], [-w(3) - 0.35, BACK - 0.35], [-w(0) - 0.35, FRONT + 0.35]]);
}
const outline = (C, xz) => C.frame([...xz, xz[0]].map(([x, z]) => V(x, 0, z)));
const windows = (C, { gap = 0.82, w = 0.66, h = 2.3, y = 0.25 } = {}) => INPUTS.forEach((_, k) => C.window(k, V((k - 1) * gap, y, FRONT), w, h));
const arrow = z => [[V(-0.14, Y, z + 0.2), V(0, Y, z), V(0.14, Y, z + 0.2)]];
// One line from every input; they join at the first module and leave at the back
const joined = (C, gap = 0.82, at = MODULES[0], end = EXIT) => C.flow(...[-1, 0, 1].map(s => [V(s * gap, Y, FRONT), V(0, Y, at)]), [V(0, Y, at), V(0, Y, end)], ...arrow(end));
const rose = (C, z = FRONT) => C.rose(V(0, H + 0.95, z), 1.02);
const line = (C, w = 2.1, h = 2.3) => STEPS.forEach((_, k) => C.module(k, V(0, 0.15, MODULES[k]), w, h));

// 1.1 The starting point
function base() {
  const C = new Composition('The starting point. Three inputs join, then pass four modules one after another.');
  skeleton(C); rose(C); windows(C); line(C); joined(C);
  return C.threads();
}

// 1.2 Parallel lanes that merge
function lanes() {
  const C = new Composition('Every input has its own lane between the columns. The first two modules work in parallel, then the lanes merge.');
  const x = 0.85, gap = 1.7, side = 2.55, h = 2.5;
  skeleton(C, { w: () => x, h, floor: false });
  outline(C, [[side, FRONT + 0.35], [side, BACK - 0.35], [-side, BACK - 0.35], [-side, FRONT + 0.35]]);
  C.frame([V(-side, 0, FRONT), ...arch(V(-side, h, FRONT), V(side, h, FRONT), 2.5), V(side, 0, FRONT)]);
  C.rose(V(0, h + 1.2, FRONT), 1.02);
  windows(C, { gap, w: 1.1, h: 2.2 });
  for (const s of [-1, 0, 1]) for (const k of [0, 1]) C.module(k, V(s * gap, 0.15, MODULES[k]), 1.2, 1.9);
  for (const k of [2, 3]) C.module(k, V(0, 0.15, MODULES[k]), 4.6, 4.1);
  C.flow(...[-1, 0, 1].map(s => [V(s * gap, Y, FRONT), V(s * gap, Y, MODULES[1]), V(0, Y, MODULES[2])]), [V(0, Y, MODULES[2]), V(0, Y, EXIT)], ...arrow(EXIT));
  return C.threads();
}

// 1.3 Funnel
function funnel() {
  const C = new Composition('The building gets narrower. A wide front takes many inputs, and every module leaves less but cleaner data.');
  const w = k => [2.35, 1.8, 1.25, 0.7][k];
  skeleton(C, { w, h: 2.3, rise: 1.15 });
  C.rose(V(0, 3.45, FRONT), 1.0);
  windows(C, { gap: 1.45, w: 0.95, h: 2.0 });
  [3.3, 2.55, 1.85, 1.15].forEach((m, k) => C.module(k, V(0, 0.15, MODULES[k]), m, 1.1 + m * 0.6));
  joined(C, 1.45);
  return C.threads();
}

// 1.4 Overlapping modules
function overlap() {
  const C = new Composition('Modules have depth, so they can overlap. Where two volumes share space, two processes work at the same time.');
  skeleton(C); rose(C); windows(C);
  STEPS.forEach((_, k) => C.module(k, V(0, 0.15, [1.75, 0.55, -0.75, -1.95][k]), k % 2 ? 1.5 : 2.2, k % 2 ? 1.8 : 2.4, { depth: 1.75 }));
  joined(C, 0.82, 2.6);
  return C.threads();
}

// 1.5 Open side
function openSide() {
  const C = new Composition('All columns stand on one side. The other side is open, so the whole process is visible like a cut through the building.');
  const x = -1.4, z = i => FRONT - i * 6 / 7;
  for (let i = 0; i < 8; i++) {
    C.column(i, V(x, 0, z(i)), V(x, H, z(i)));
    if (i < 7) C.frame(arch(V(x, H, z(i)), V(x, H, z(i + 1))));
  }
  C.frame([...arch(V(x, H, FRONT), V(-x, H, FRONT)), V(-x, 0, FRONT)]);
  outline(C, [[-x + 0.35, FRONT + 0.35], [-x + 0.35, BACK - 0.35], [x - 0.35, BACK - 0.35], [x - 0.35, FRONT + 0.35]]);
  rose(C); windows(C); line(C); joined(C);
  return C.threads();
}

// 1.6 Wide front
function wideFront() {
  const C = new Composition('The front is wider than the building, so inputs can be added on both sides. Thin windows are free places.');
  const gap = 0.82, e = 3.05;
  skeleton(C, { floor: false }); rose(C); windows(C); line(C);
  const free = [-3, -2, 2, 3].map(s => C.outline(V(s * gap, 0.25, FRONT), 0.66, 2.3));
  C.frame(...free, ...[-3, -2, 2, 3].map(s => [V(s * gap, Y, FRONT), V(0, Y, MODULES[0])]));
  const a = W + 0.35;
  outline(C, [[e, FRONT + 0.35], [e, FRONT - 0.35], [a, FRONT - 0.35], [a, BACK - 0.35], [-a, BACK - 0.35], [-a, FRONT - 0.35], [-e, FRONT - 0.35], [-e, FRONT + 0.35]]);
  joined(C);
  return C.threads();
}

// 1.7 Rose at the end
function roseAtEnd() {
  const C = new Composition('The rose stands at the end of the line. Data comes in through the windows and becomes the whole picture in the rose.');
  skeleton(C); windows(C, { w: 0.7, h: 3.2 }); line(C);
  C.rose(V(0, 2.95, BACK), 1.25);
  C.flow(...[-1, 0, 1].map(s => [V(s * 0.82, Y, FRONT), V(0, Y, MODULES[0])]), [V(0, Y, MODULES[0]), V(0, Y, MODULES[3]), V(0, 2.95, BACK)]);
  return C.threads();
}

// 1.8 Round end (from composition 4)
function roundEnd() {
  const C = new Composition('The line ends in a half circle of columns, taken from composition 4. The result is collected there, in the centre.');
  const c = -1.45, key = V(0, H + W * Math.sqrt(3), c), top = [];
  const at = [[W, 3.1], [W, 0.85], ...[0, 60, 120, 180].map(d => { const p = around(W, d * Math.PI / 180); return [p.x, p.z + c]; }), [-W, 0.85], [-W, 3.1]];
  at.forEach(([x, z], i) => { top[i] = V(x, H, z); C.column(i, V(x, 0, z), top[i]); });
  for (let i = 0; i < 7; i++) C.frame(arch(top[i], top[i + 1], 1.1));
  for (const k of [0, 1, 2]) C.frame(arch(top[7 - k], top[k]));
  for (const i of [3, 4]) C.frame(bend(top[i], top[i].clone().lerp(key, 0.3).setY(key.y), key));
  C.frame([V(0, key.y, FRONT), key]);
  const r = W + 0.35, round = Array.from({ length: 25 }, (_, i) => around(r, i / 24 * Math.PI)).map(p => [p.x, p.z + c]);
  outline(C, [[r, FRONT + 0.35], ...round, [-r, FRONT + 0.35]]);
  rose(C); windows(C);
  STEPS.forEach((_, k) => C.module(k, V(0, 0.15, [2.15, 1.15, 0.15, -0.85][k]), 2.1, 2.3));
  C.flow(...[-1, 0, 1].map(s => [V(s * 0.82, Y, FRONT), V(0, Y, 2.15)]), [V(0, Y, 2.15), V(0, Y, c - 0.35)], ring(0.22, 0, 24).map(p => p.add(V(0, Y, c - 0.57))));
  return C.threads();
}

// 1.9 Side arms (from composition 5)
function sideArms() {
  const C = new Composition('Side arms, taken from composition 5. The main line stays free; data that needs a person steps aside, is checked and goes back.');
  const l = 2.75, a = W + 0.35, z1 = ROWS[2], z2 = BACK, m = (z1 + z2) / 2;
  skeleton(C, { floor: false }); rose(C); windows(C);
  for (const s of [-1, 1]) C.frame([V(s * l, 0, z1), ...arch(V(s * l, 1.9, z1), V(s * l, 1.9, z2)), V(s * l, 0, z2)]);
  const e = l + 0.3, right = [[a, FRONT + 0.35], [a, z1 + 0.35], [e, z1 + 0.35], [e, z2 - 0.35]];
  outline(C, [...right, ...right.slice().reverse().map(([x, z]) => [-x, z])]);
  [1.9, 0.75, -0.4].forEach((z, k) => C.module(k, V(0, 0.15, z), 2.1, 2.3));
  C.module(3, V(2.1, 0.15, m), 1.5, 2.3, { a: 0 });
  joined(C, 0.82, 1.9);
  const back = [[0, m], [l + 0.65, m], [l + 0.65, 2.5], [0, 2.5]].map(([x, z]) => V(x, Y, z)); // the way back to the first module
  C.flow(back, [V(0.2, Y, 2.64), V(0, Y, 2.5), V(0.2, Y, 2.36)]);
  return C.threads();
}

export const TEXT = { all: 'Nine linear variants', one: i => `Variant 1.${i + 1}`, number: i => `1.${i + 1}`, intro: 'Composition 1, developed further: all inputs in one front, modules one after another in one line. Click a square to look closer.' };
export const VIEW = { overview: [0.24, 1.3, 1], closeUp: [1.25, 0.6, 1], spacing: 10.6, distance: 18 };
export const BUILDERS = [base, lanes, funnel, overlap, openSide, wideFront, roseAtEnd, roundEnd, sideArms];
