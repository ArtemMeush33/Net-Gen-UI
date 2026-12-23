// Seven measurements of how well a form displays a project. All are computed from the geometry, 0-100, higher is better.
import { sub, dist, layout } from './layouts.js';
import { expand, grown } from './projects.js';

export const METRICS = {
  visible: { name: 'Visibility', ask: 'Can I see every element?', how: 'Share of elements not covered by a nearer one, average of 16 camera angles.' },
  lines: { name: 'Clean lines', ask: 'Can I follow a line without getting lost?', how: 'How rarely lines cross on screen, average of 16 camera angles.' },
  trace: { name: 'Direct path', ask: 'Is it quick to see who works on what?', how: 'Straight distance from person to organ, divided by the length of the process line.' },
  near: { name: 'Closeness', ask: 'Do linked parts sit together?', how: 'How often a linked pair of organs is closer than a pair with no link.' },
  order: { name: 'Order', ask: 'Can I see levels and steps?', how: 'How well height, or distance from the core, matches the level of an organ.' },
  sides: { name: 'Clear groups', ask: 'Can I tell people, organs and addons apart by place?', how: 'Share of elements whose three closest neighbours are of the same kind.' },
  grow: { name: 'Room to grow', ask: 'Does it stay familiar when the project grows?', how: 'The project gets 50% more organs: how little the old ones move, times how much stays visible.' },
};

const VIEWS = []; // 8 directions around, from two heights
for (const e of [0.2, 0.65]) for (let k = 0; k < 8; k++) { const a = (k + 0.3) / 8 * Math.PI * 2; VIEWS.push([a, e]); }
const project = ([a, e]) => p => { // orthographic screen: x, y, depth (bigger = nearer)
  const x = p[0] * Math.cos(a) - p[2] * Math.sin(a), z = p[0] * Math.sin(a) + p[2] * Math.cos(a);
  return [x, p[1] * Math.cos(e) - z * Math.sin(e), p[1] * Math.sin(e) + z * Math.cos(e)];
};
const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);

function visibility({ nodes }) {
  return mean(VIEWS.map(v => { const q = nodes.map(n => project(v)(n.p)); // hidden = its centre is behind a nearer figure
    return mean(q.map((a, i) => q.some((b, j) => j !== i && b[2] > a[2] && Math.hypot(a[0] - b[0], a[1] - b[1]) < nodes[j].r) ? 0 : 1)); }));
}
function crossings({ lines }) {
  const cut = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < -1e-12 && s(c, d, a) * s(c, d, b) < -1e-12; };
  return mean(VIEWS.map(v => { const q = lines.map(l => l.pts.map(project(v))); let n = 0;
    for (let i = 0; i < q.length; i++) for (let j = 0; j < i; j++) { let hit = 0; for (let s = 1; s < q[i].length && !hit; s++) for (let t = 1; t < q[j].length && !hit; t++) if (cut(q[i][s - 1], q[i][s], q[j][t - 1], q[j][t])) hit = 1; n += hit; }
    return n * 2 / lines.length; })); // how many other lines an average line crosses
}
const rank = a => { const s = [...a].sort((x, y) => x - y); return a.map(x => (s.indexOf(x) + s.lastIndexOf(x)) / 2); };
function correlation(a, b) { const x = rank(a), y = rank(b), mx = mean(x), my = mean(y); let n = 0, p = 0, q = 0; x.forEach((v, i) => { n += (v - mx) * (y[i] - my); p += (v - mx) ** 2; q += (y[i] - my) ** 2; }); return p && q ? n / Math.sqrt(p * q) : 0; }

export function assess(form, project0) {
  const g = expand(project0), L = layout(form, g), organs = L.nodes.filter(n => n.role === 'organ'), core = L.nodes[0].p;
  const visible = visibility(L), out = { visible };
  out.lines = 1 / (1 + crossings(L) / 4); // 4 crossings per line = 50 points
  out.trace = mean(L.lines.filter(l => l.kind === 'process').map(l => { let s = 0; for (let i = 1; i < l.pts.length; i++) s += dist(l.pts[i], l.pts[i - 1]); return Math.min(1, dist(l.pts[0], l.pts[l.pts.length - 1]) / s); }));
  const linked = new Set(g.links.map(l => [...l].sort((a, b) => a - b).join())), yes = [], no = [];
  organs.forEach((a, i) => organs.forEach((b, j) => { if (j > i) (linked.has(`${i},${j}`) ? yes : no).push(dist(a.p, b.p)); }));
  out.near = mean(yes.map(y => mean(no.map(n => n > y ? 1 : n === y ? 0.5 : 0)))); // 50 = no better than chance
  const levels = organs.map(o => o.level);
  out.order = new Set(levels).size < 2 ? null : Math.max(Math.abs(correlation(levels, organs.map(o => o.p[1]))), Math.abs(correlation(levels, organs.map(o => dist(o.p, core)))));
  const rest = L.nodes.slice(1);
  out.sides = mean(rest.map(n => mean([...rest].filter(m => m !== n).sort((a, b) => dist(a.p, n.p) - dist(b.p, n.p)).slice(0, 3).map(m => m.role === n.role ? 1 : 0))));
  const G = layout(form, expand(grown(project0))), moved = mean(organs.map((o, i) => dist(o.p, G.nodes[1 + i].p)));
  out.grow = Math.max(0, 1 - moved) * Math.min(1, visibility(G) / visible);
  for (const k in out) out[k] = out[k] === null ? null : Math.round(out[k] * 100);
  let s = 0, w = 0; for (const k in out) if (out[k] !== null) { s += out[k] * project0.needs[k]; w += project0.needs[k]; }
  return { metrics: out, score: Math.round(s / w) };
}
