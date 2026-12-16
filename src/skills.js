// Skills layer (2026-12-16): AI skills are their own top layer, one sphere per skill.
// - One sphere per unique skill name; a skill used by several agents is still one sphere, linked to each agent.
// - Spheres sit on a flat hexagonal grid and touch their neighbours (close packing, Flower of Life in plan).
// - Each sphere grows over the agents that use it: it takes the free grid cell nearest to them.

import { STYLE } from './style.js';

const SQ3 = Math.sqrt(3);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// agents: data.agents; agentPos: id -> [x, y, z] of the agent figure; y: height of the sphere centres
export function growSkills(agents, agentPos, y) {
  const R = STYLE.skill.radius;
  const byName = new Map();
  for (const a of agents) for (const name of a.skills || []) {
    if (!byName.has(name)) byName.set(name, { id: `skill:${slug(name)}`, name, agents: [] });
    byName.get(name).agents.push(a.id);
  }
  const skills = [...byName.values()];

  // hex grid cell (q, r) -> plan position; neighbours are 2R apart, so spheres just touch
  const cell = (q, r) => [2 * R * (q + r / 2), 2 * R * (r * SQ3 / 2)];
  const toCell = (x, z) => { const r = Math.round(z / (R * SQ3)); return [Math.round(x / (2 * R) - r / 2), r]; };
  const taken = new Set();
  const key = (q, r) => `${q},${r}`;

  // skills shared by more agents go first, so they get the spot between their agents
  skills.sort((a, b) => b.agents.length - a.agents.length);
  for (const s of skills) {
    const ps = s.agents.map(id => agentPos[id]).filter(Boolean);
    const tx = ps.reduce((t, p) => t + p[0], 0) / (ps.length || 1);
    const tz = ps.reduce((t, p) => t + p[2], 0) / (ps.length || 1);
    const [q0, r0] = toCell(tx, tz);
    let best = null;
    for (let ring = 0; ring < 12 && !best; ring++) { // search outwards ring by ring
      for (let dq = -ring; dq <= ring; dq++) for (let dr = -ring; dr <= ring; dr++) {
        const q = q0 + dq, r = r0 + dr;
        if (taken.has(key(q, r))) continue;
        const [x, z] = cell(q, r);
        const d = Math.hypot(x - tx, z - tz);
        if (!best || d < best.d) best = { q, r, x, z, d };
      }
    }
    taken.add(key(best.q, best.r));
    s.center = [best.x, y, best.z];
  }

  // figure records like the other organisms use; verts = contact points with the 6 neighbours + poles,
  // so two touching spheres share exactly one point (point contact)
  return skills.map(s => {
    const [x, , z] = s.center;
    const verts = [[0, R], [0, -R]].map(([dy]) => [x, y + dy, z]);
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3;
      verts.push([x + Math.cos(a) * R, y, z + Math.sin(a) * R]);
    }
    return { id: s.id, type: 'skill', order: 3, name: s.name, agents: s.agents, radius: R, solid: { kind: 'sphere', center: s.center, verts, faces: [] } };
  });
}
