// How each of the nine forms would arrange ANY project. Simplified: only positions and lines, no ornament.
// All forms get the same help: linked organs are placed as close together as the form allows.
const TAU = Math.PI * 2;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const len = a => Math.hypot(...a);
export const dist = (a, b) => len(sub(a, b));
const unit = a => { const l = len(a); return l < 1e-6 ? [0, 1, 0] : mul(a, 1 / l); };
const mix = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
const fib = (i, n) => { const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
const step = n => [6, 12, 24, 48].find(c => c >= n) || n; // room is added in steps, so small growth moves nothing
const O = [0, 0, 0];

// Give each organ a free slot: the one closest to the organs it is linked to
function assign(slots, g) {
  const free = slots.map((_, i) => i), pos = [];
  g.organs.forEach(o => {
    const near = g.links.filter(l => l.includes(o.i)).map(l => pos[l[0] === o.i ? l[1] : l[0]]).filter(Boolean);
    let best = 0, bs = 1e9;
    free.forEach((s, k) => { const c = near.reduce((t, q) => t + dist(q, slots[s]), 0) / (near.length || 1) + k * 1e-6; if (c < bs) { bs = c; best = k; } });
    pos[o.i] = slots[free.splice(best, 1)[0]];
  });
  return pos;
}
// Satellites fan out from their organ, away from the middle
function outside(g, organs, R, centre = O) {
  const seen = {};
  return g.addons.map(a => {
    const k = seen[a.organ] = (seen[a.organ] || 0) + 1, d = unit(sub(organs[a.organ], centre));
    const side = unit([d[2] + 0.01, 0.3, -d[0]]), up = unit([d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]]);
    const s = k === 1 ? 0 : 0.4, t = k * 2.1;
    return add(centre, mul(unit(add(d, add(mul(side, s * Math.cos(t)), mul(up, s * Math.sin(t))))), R));
  });
}
const START = { business: 0, user: TAU / 3, ai: TAU * 2 / 3 };
const arcSeat = (p, span = TAU / 3 * 0.8) => START[p.role] + (p.k + 0.5) / p.n * span; // each side has its own third of a circle
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

const FORMS = {
  Saturn(g) {
    const organs = assign(Array.from({ length: step(g.organs.length) }, (_, i) => fib(i, step(g.organs.length))), g);
    const on = (r, a) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; return [x * 0.95, x * 0.31, z]; };
    const people = g.people.map(p => on(2, arcSeat(p)));
    return { organs, people, addons: outside(g, organs, 1.75), route: (p, o) => {
      const a0 = arcSeat(g.people[p]), da = wrap(Math.atan2(organs[o][2], organs[o][0]) - a0);
      return [people[p], ...[1, 2, 3, 4, 5].map(k => on(1.75, a0 + da * k / 5)), mul(organs[o], 1.3), organs[o]];
    } };
  },
  Heart(g) {
    const n = step(g.organs.length), slots = Array.from({ length: n * 2 }, (_, i) => fib(i, n * 2)).filter(d => d[1] < 0.55).map(d => mul(d, 1.5));
    const organs = assign(slots, g);
    const people = g.people.map((p, i) => { const a = arcSeat(p), r = 0.35 + 0.55 * ((i % 2) ? 1 : 0.6); return [Math.cos(a) * r, 1.9, Math.sin(a) * r]; });
    return { organs, people, addons: outside(g, organs, 2.1), route: (p, o) => [people[p], [people[p][0] * 0.4, 1.1, people[p][2] * 0.4], [0, 0.4, 0], O, add(mul(organs[o], 0.55), [0, 0.15, 0]), organs[o]] };
  },
  Body(g) { // six fixed places in the torso; several organs share one place when there are more
    const zones = [[-0.4, 0.75, 0], [0.4, 0.75, 0], [-0.3, 0.2, 0.1], [0.3, 0.2, 0.1], [0, -0.25, 0.1], [0, -0.65, 0.05]], n = step(g.organs.length);
    const slots = Array.from({ length: n }, (_, i) => add(zones[i % 6], n === 6 ? O : mul(fib(Math.floor(i / 6), n / 6), 0.2)));
    const organs = assign(slots, g), spot = { business: [-1.6, 1.0, 0.5], user: [1.6, 1.0, 0.5], ai: [0, 1.9, 0] };
    const people = g.people.map(p => p.n === 1 ? spot[p.role] : add(spot[p.role], mul(fib(p.k, p.n), 0.17 * Math.cbrt(p.n))));
    return { core: [0.05, 0.72, 0.15], organs, people, addons: outside(g, organs, 1.5), route: (p, o) => {
      const r = g.people[p].role, s = r === 'user' ? 1 : -1;
      return r === 'ai' ? [people[p], [0, 1.3, 0], [0.05, 0.72, 0.15], organs[o]] : [people[p], [s * 1.2, 0.5, 0.1], [s * 0.75, 1.15, 0], [0.05, 0.72, 0.15], organs[o]];
    } };
  },
  Cell(g) {
    const n = step(g.organs.length), a = Math.ceil(n / 3);
    const slots = [...Array.from({ length: a }, (_, i) => mul(fib(i, a), 0.55)), ...Array.from({ length: n - a }, (_, i) => mul(fib(i, n - a), 1.0))];
    const organs = assign(slots, g), people = g.people.map((p, i) => { const t = arcSeat(p); return [Math.cos(t) * 1.65, i % 2 ? 0.3 : -0.3, Math.sin(t) * 1.65]; });
    return { organs, people, addons: outside(g, organs, 1.4), route: (p, o) => [people[p], mul(people[p], 0.75), add(mix(people[p], organs[o], 0.7), [0, 0.12, 0]), organs[o]] };
  },
  Tree(g) {
    const kids = i => g.organs.filter(o => o.parent === i), leaves = i => Math.max(1, kids(i).reduce((s, k) => s + leaves(k.i), 0)), organs = [];
    const walk = (parent, from, to, level) => { // each branch gets a slice of the circle that fits its leaves
      const list = kids(parent), total = list.reduce((s, k) => s + leaves(k.i), 0); let a = from;
      list.forEach(k => {
        const w = (to - from) * leaves(k.i) / total, m = a + w / 2, only = parent !== null && list.length === 1;
        const base = parent === null ? O : organs[parent], r = (list.length === 1 && parent === null) ? 0.1 : 0.45 + 0.5 * level;
        organs[k.i] = only ? add(base, [Math.cos(m) * 0.2, 0.55, Math.sin(m) * 0.2]) : [Math.cos(m) * r, 0.9 + level * 0.6, Math.sin(m) * r];
        walk(k.i, a, a + w, level + 1); a += w;
      });
    };
    walk(null, 0, TAU, 0);
    const people = g.people.map(p => { const a = arcSeat(p); return [Math.cos(a) * 1.1, -0.7, Math.sin(a) * 1.1]; });
    const up = o => { const out = [organs[o]]; for (let q = g.organs[o].parent; q !== null; q = g.organs[q].parent) out.unshift(organs[q]); return out; };
    const addons = g.addons.map((a, i) => { const p = organs[a.organ], t = Math.atan2(p[2], p[0]) + (a.k % 3 - 1) * 0.45; return add(p, [Math.cos(t) * 0.55, 0.12 * (i % 3), Math.sin(t) * 0.55]); });
    return { organs, people, addons, route: (p, o) => [people[p], [people[p][0] * 0.3, -0.35, people[p][2] * 0.3], O, ...up(o)] };
  },
  Brain(g) { // two halves; linked nodes pull together, all nodes push apart
    const n = g.organs.length, pos = g.organs.map(o => { const d = fib((o.i * 7) % 48, 48); return [d[0], d[1] * 0.8, d[2] * 1.2]; });
    for (let t = 0; t < 260; t++) {
      const f = pos.map(() => [0, 0, 0]);
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const d = sub(pos[i], pos[j]), l = Math.max(0.08, len(d)), k = 0.05 / l ** 3; f[i] = add(f[i], mul(d, k)); f[j] = sub(f[j], mul(d, k)); }
      g.links.forEach(([a, b]) => { const d = sub(pos[b], pos[a]), k = 0.35 * (len(d) - 0.45) / Math.max(0.1, len(d)); f[a] = add(f[a], mul(d, k)); f[b] = sub(f[b], mul(d, k)); });
      pos.forEach((p, i) => { const l = len(p); f[i] = add(f[i], mul(p, l > 1.15 ? -0.6 * (l - 1.15) / l : l < 0.35 ? 0.4 : 0)); const m = mul(f[i], 0.3), s = Math.min(1, 0.12 / Math.max(1e-6, len(m))); pos[i] = add(p, mul(m, s)); });
    }
    const people = g.people.map(p => { const a = arcSeat(p); return p.role === 'ai' ? [Math.cos(a * 3) * 0.5, 1.6, Math.sin(a * 3) * 0.5] : [Math.cos(a) * 1.6, -0.8, Math.sin(a) * 1.6]; });
    const near = p => pos.reduce((b, q, i) => dist(q, p) < dist(pos[b], p) ? i : b, 0);
    const path = (a, b) => { const prev = { [a]: -1 }, q = [a]; while (q.length) { const u = q.shift(); if (u === b) break; g.links.forEach(l => { const v = l[0] === u ? l[1] : l[1] === u ? l[0] : -1; if (v >= 0 && !(v in prev)) { prev[v] = u; q.push(v); } }); } if (!(b in prev)) return [b]; const out = []; for (let v = b; v !== -1; v = prev[v]) out.unshift(v); return out; };
    return { organs: pos, people, addons: outside(g, pos, 1.65), route: (p, o) => [people[p], ...path(near(people[p]), o).map(i => pos[i])] };
  },
  Helix(g) {
    const order = []; const walk = i => g.organs.filter(o => o.parent === i).forEach(o => { order.push(o.i); walk(o.i); }); walk(null);
    const n = order.length, organs = [], H = 1.5; // steps go bottom to top
    order.forEach((o, k) => { const u = (k + 0.5) / n, t = k * 1.9; organs[o] = [Math.cos(t) * 0.16, (u * 2 - 1) * H, Math.sin(t) * 0.16]; });
    const at = (r, y) => { const s = { business: 0, user: Math.PI, ai: Math.PI / 2 }[r], a = y / H * 2.6 + s; return [Math.cos(a) * 0.85, y, Math.sin(a) * 0.85]; };
    const taken = { business: [], user: [], ai: [] };
    const ys = g.people.map((p, i) => { const w = g.processes.filter(x => x.person === i).map(x => organs[x.organ][1]); return w.length ? w.reduce((a, b) => a + b) / w.length : (p.k / p.n * 2 - 1) * H; });
    for (const r in taken) { const ids = g.people.map((p, i) => i).filter(i => g.people[i].role === r).sort((a, b) => ys[a] - ys[b]), gap = Math.min(0.42, 2 * H / Math.max(1, ids.length)); ids.forEach((i, k) => { if (k && ys[i] < ys[ids[k - 1]] + gap) ys[i] = ys[ids[k - 1]] + gap; }); const over = ids.length ? ys[ids[ids.length - 1]] - H * 1.05 : 0; if (over > 0) ids.forEach(i => { ys[i] -= over; }); }
    const people = g.people.map((p, i) => at(p.role, ys[i]));
    const seen = {}, addons = g.addons.map(a => { const y = organs[a.organ][1], k = seen[a.organ] = (seen[a.organ] || 0) + 1, t = a.organ * 1.9 + k * 1.3; return [Math.cos(t) * 1.3, y, Math.sin(t) * 1.3]; });
    return { organs, people, addons, route: (p, o) => { const r = g.people[p].role, y0 = ys[p], y1 = organs[o][1]; return [people[p], ...[1, 2, 3, 4].map(k => at(r, y0 + (y1 - y0) * k / 4)), organs[o]]; } };
  },
  Crystal(g) {
    const slots = []; for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) if ((x + y + z) % 2 === 0 && (x || y || z)) slots.push([x, y, z]);
    slots.sort((a, b) => len(a) - len(b) || a[1] - b[1] || a[0] - b[0] || a[2] - b[2]);
    const s = 0.42, n = step(g.organs.length), organs = assign(slots.slice(0, n).map(v => mul(v, s)), g), R = len(slots[n - 1]) * s;
    const people = g.people.map(p => { const a = arcSeat(p); return [Math.cos(a) * (R + 0.6), p.k % 2 ? 0.35 : -0.35, Math.sin(a) * (R + 0.6)]; });
    return { organs, people, addons: outside(g, organs, R + 0.6), route: (p, o) => [people[p], mul(unit(add(unit(people[p]), unit(organs[o]))), R + 0.35), mul(unit(organs[o]), R + 0.2), organs[o]] };
  },
  Gyroscope(g) {
    const n = step(g.organs.length), pl = { business: a => [Math.cos(a), Math.sin(a), 0], user: a => [Math.cos(a), 0, Math.sin(a)], ai: a => [0, Math.cos(a), Math.sin(a)] };
    const cross = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]], slots = cross.slice(); // crossings first, then along the rings
    for (let k = 1; slots.length < n; k++) for (const r in pl) for (let q = 0; q < 4 && slots.length < n; q++) slots.push(pl[r](q * Math.PI / 2 + [0, Math.PI / 6, Math.PI / 3, Math.PI / 12, Math.PI / 12 * 5][k]));
    const organs = assign(slots, g), seat = p => Math.PI / 4 + p.k / p.n * TAU, people = g.people.map(p => mul(pl[p.role](seat(p)), 1.35));
    return { organs, people, addons: outside(g, organs, 1.8), route: (p, o) => {
      const P = pl[g.people[p].role], a0 = seat(g.people[p]); let b = [1e9, 0];
      for (let k = 0; k < 72; k++) { const a = k / 72 * TAU, d = dist(P(a), organs[o]); if (d < b[0]) b = [d, a]; }
      const da = wrap(b[1] - a0); return [people[p], ...[1, 2, 3, 4, 5].map(k => mul(P(a0 + da * k / 5), 1.18)), organs[o]];
    } };
  },
};
export const FORM_NAMES = Object.keys(FORMS);

// Every result is scaled into the same ball of radius 1, so each form gets the same screen space
export function layout(form, g) {
  const L = FORMS[form](g), nodes = [{ role: 'core', name: 'Core', p: L.core || O, r: 0.13 }];
  const who = { business: 'Business', user: 'User', ai: 'AI' };
  g.organs.forEach(o => nodes.push({ role: 'organ', name: o.name, p: L.organs[o.i], r: 0.07, level: o.level }));
  g.people.forEach((p, i) => nodes.push({ role: p.role, name: `${who[p.role]} ${p.k + 1}`, p: L.people[i], r: 0.06 }));
  g.addons.forEach((a, i) => nodes.push({ role: 'addon', name: `Addon of ${g.organs[a.organ].name}`, p: L.addons[i], r: 0.05 }));
  const oi = i => 1 + i, pi = i => 1 + g.organs.length + i, ai = i => 1 + g.organs.length + g.people.length + i;
  const lines = [
    ...g.processes.map(x => ({ kind: 'process', a: pi(x.person), b: oi(x.organ), pts: L.route(x.person, x.organ) })),
    ...g.links.map(l => ({ kind: 'link', a: oi(l[0]), b: oi(l[1]), pts: [L.organs[l[0]], L.organs[l[1]]] })),
    ...g.addons.map((a, i) => ({ kind: 'addon', a: ai(i), b: oi(a.organ), pts: [L.addons[i], L.organs[a.organ]] })),
  ];
  const lo = [0, 1, 2].map(k => Math.min(...nodes.map(n => n.p[k]))), hi = [0, 1, 2].map(k => Math.max(...nodes.map(n => n.p[k]))), c = mul(add(lo, hi), 0.5);
  const R = Math.max(...nodes.map(n => dist(n.p, c))), fit = p => mul(sub(p, c), 1 / R);
  nodes.forEach(n => { n.p = fit(n.p); });
  lines.forEach(l => { l.pts = l.pts.map(fit); });
  return { nodes, lines };
}
