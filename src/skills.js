// Skills layer (2026-12-16): AI skills are their own top layer, one sphere per skill.
// - One sphere per unique skill name; a skill used by several agents is still one sphere, linked to each agent.
// - Spheres sit on a flat hexagonal grid (close packing, Flower of Life in plan).
// - Skills are grouped (data.skillGroups, by domain): each group is a compact cluster of touching spheres.
//   Groups keep at least one empty cell between them; the group nearest its agents' side of the layer.
// - Every empty cell inside the layer gets a "potential sphere": just its equator circle (see figures.js).

import { STYLE } from './style.js';

const SQ3 = Math.sqrt(3);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]; // axial hex directions
const hexDist = (a, b) => (Math.abs(a[0] - b[0]) + Math.abs(a[0] + a[1] - b[0] - b[1]) + Math.abs(a[1] - b[1])) / 2;

// cells of a hex ring at distance n around (0, 0)
function ringCells(n) {
  if (n === 0) return [[0, 0]];
  const out = [];
  let c = [DIRS[4][0] * n, DIRS[4][1] * n];
  for (let side = 0; side < 6; side++) for (let k = 0; k < n; k++) { out.push(c); c = [c[0] + DIRS[side][0], c[1] + DIRS[side][1]]; }
  return out;
}
// first n cells of a spiral: a compact cluster
function spiral(n) {
  const out = [];
  for (let r = 0; out.length < n; r++) out.push(...ringCells(r));
  return out.slice(0, n);
}

// agents: data.agents; groups: data.skillGroups; agentPos: id -> [x, y, z]; y: height of the sphere centres
// returns { figs, groups: [{ name, center }], ghosts: [[x, y, z]] }
export function growSkills(agents, groups, agentPos, y) {
  const R = STYLE.skill.radius;
  const byName = new Map();
  for (const a of agents) for (const name of a.skills || []) {
    if (!byName.has(name)) byName.set(name, { id: `skill:${slug(name)}`, name, agents: [] });
    byName.get(name).agents.push(a.id);
  }
  // group of each skill; skills missing from the groups go to "Other"
  const groupOf = new Map();
  for (const [g, names] of Object.entries(groups || {})) if (Array.isArray(names)) names.forEach(n => groupOf.set(n, g));
  const clusters = new Map();
  for (const s of byName.values()) {
    const g = groupOf.get(s.name) || 'Other';
    if (!clusters.has(g)) clusters.set(g, []);
    clusters.get(g).push(s);
  }

  // plan position of a cell; centre of the layer = above all agents
  const all = Object.values(agentPos);
  const cx = all.reduce((t, p) => t + p[0], 0) / all.length, cz = all.reduce((t, p) => t + p[2], 0) / all.length;
  const cell = ([q, r]) => [cx + 2 * R * (q + r / 2), y, cz + R * SQ3 * r];

  // each cluster: a spiral of its size; radius = its outer ring
  const list = [...clusters.entries()].map(([name, skills]) => {
    skills.sort((a, b) => b.agents.length - a.agents.length); // shared skills in the middle of the cluster
    const shape = spiral(skills.length);
    const ps = skills.flatMap(s => s.agents.map(id => agentPos[id])).filter(Boolean);
    const ax = ps.reduce((t, p) => t + p[0], 0) / ps.length - cx, az = ps.reduce((t, p) => t + p[2], 0) / ps.length - cz;
    return { name, skills, shape, radius: Math.max(...shape.map(c => hexDist(c, [0, 0]))), want: Math.atan2(az, ax) };
  });

  // seeds: one cluster in the middle if alone, otherwise around a ring, each near its agents' direction
  let seeds = [[0, 0]];
  if (list.length > 1) {
    list.sort((a, b) => a.want - b.want);
    const rMax = Math.max(...list.map(c => c.radius));
    for (let d = 2 * rMax + 2; d < 40; d++) {
      const ring = ringCells(d);
      const ang = c => { const [x, , z] = cell(c); return Math.atan2(z - cz, x - cx); };
      const step = Math.PI * 2 / list.length;
      const start = list[0].want;
      const pick = list.map((c, i) => {
        const target = start + i * step;
        return ring.reduce((best, cc) => {
          const diff = Math.abs(Math.atan2(Math.sin(ang(cc) - target), Math.cos(ang(cc) - target)));
          return !best || diff < best.diff ? { cc, diff } : best;
        }, null).cc;
      });
      const ok = pick.every((a, i) => pick.every((b, j) => i >= j || hexDist(a, b) >= list[i].radius + list[j].radius + 2));
      if (ok) { seeds = pick; break; }
    }
  }

  const figs = [], out = [], used = new Set();
  const key = c => `${c[0]},${c[1]}`;
  list.forEach((c, i) => {
    const seed = seeds[i] || [0, 0];
    c.skills.forEach((s, k) => {
      const at = [seed[0] + c.shape[k][0], seed[1] + c.shape[k][1]];
      used.add(key(at));
      s.center = cell(at);
      s.group = c.name;
      figs.push(s);
    });
    out.push({ name: c.name, center: cell(seed), radius: c.radius });
  });

  // potential spheres: every free cell within the area the clusters span
  const reach = Math.max(...list.map((c, i) => hexDist(seeds[i] || [0, 0], [0, 0]) + c.radius));
  const ghosts = [];
  for (let n = 0; n <= reach; n++) for (const c of ringCells(n)) if (!used.has(key(c))) ghosts.push(cell(c));

  // figure records like the other organisms use; verts = contact points with the 6 neighbours + poles,
  // so two touching spheres share exactly one point (point contact)
  const records = figs.map(s => {
    const [x, , z] = s.center;
    const verts = [[x, y + R, z], [x, y - R, z]];
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      verts.push([x + Math.cos(a) * R, y, z + Math.sin(a) * R]);
    }
    return { id: s.id, type: 'skill', order: 3, name: s.name, group: s.group, agents: s.agents, radius: R, solid: { kind: 'sphere', center: s.center, verts, faces: [] } };
  });
  return { figs: records, groups: out, ghosts };
}
