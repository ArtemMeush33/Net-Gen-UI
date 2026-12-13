// Growth rules: positions are NOT hardcoded. Each organism grows one figure at a time
// on its lattice; every new figure takes the free slot whose contacts with the figures
// already placed best match the relations in the data (decided grammar):
//   strong relation -> face contact, medium -> edge (or square face), group -> point.
// Same data => same form. Different data => different form.

import {
  v, octahedron, tetraOnOctaFace, tetrasBetween, truncatedOctahedron, cuboctahedron,
  cubeOnVertex, contactType, subdivideTriangle, tetraOnTriangle,
  OCTA_EDGE_NEIGHBOURS, OCTA_POINT_NEIGHBOURS, TO_HEX_NEIGHBOURS, TO_SQUARE_NEIGHBOURS,
} from './lattice.js';

const FLATTEN = 0.6; // penalty per unit of height: keeps organisms spread horizontally (layers are horizontal)

function pickNext(unplaced, placedIds, relatedFn) {
  let best = null, bestScore = -Infinity;
  for (const m of unplaced) {
    const toPlaced = [...placedIds].filter(id => relatedFn(m.id, id)).length;
    const degree = unplaced.filter(o => o !== m && relatedFn(m.id, o.id)).length;
    const score = toPlaced * 10 + degree;
    if (score > bestScore) { best = m; bestScore = score; }
  }
  return best;
}

// ---------------- people: octahedra in the tetra-octa honeycomb ----------------

export function growTeam(members, allPeople) {
  const ids = new Set(members.map(m => m.id));
  const byId = Object.fromEntries(allPeople.map(p => [p.id, p]));
  const reports = (a, b) => byId[a]?.reportsTo === b || byId[b]?.reportsTo === a;
  const related = (a, b) => ids.has(a) && ids.has(b) && reports(a, b);

  const placed = new Map(); // id -> centre
  const used = new Set();
  const unplaced = [...members];

  // seed: the member with the most direct reports inside the group
  unplaced.sort((a, b) => members.filter(x => related(x.id, b.id)).length - members.filter(x => related(x.id, a.id)).length);
  const seed = unplaced.shift();
  placed.set(seed.id, [1, 0, 0]);
  used.add(v.key([1, 0, 0]));

  while (unplaced.length) {
    const m = pickNext(unplaced, new Set(placed.keys()), related);
    unplaced.splice(unplaced.indexOf(m), 1);

    const candidates = new Map();
    for (const c of placed.values()) {
      for (const o of [...OCTA_EDGE_NEIGHBOURS, ...OCTA_POINT_NEIGHBOURS]) {
        const p = v.add(c, o);
        if (!used.has(v.key(p))) candidates.set(v.key(p), p);
      }
    }
    let best = null, bestScore = -Infinity;
    for (const p of candidates.values()) {
      let s = 0;
      for (const [qid, q] of placed) {
        const ct = octaContact(p, q);
        if (related(m.id, qid)) s += ct === 'edge' ? 6 : ct === 'point' ? 2 : -3;
        else s += ct === 'edge' ? -4 : ct === 'point' ? 1 : 0;
      }
      s -= Math.abs(p[1]) * FLATTEN + v.len(p) * 0.01;
      if (s > bestScore) { bestScore = s; best = p; }
    }
    placed.set(m.id, best);
    used.add(v.key(best));
  }

  const figures = members.map(m => ({ id: m.id, type: 'person', order: 1, solid: octahedron(placed.get(m.id)) }));
  return { figures, octaCentres: placed };
}

function octaContact(a, b) {
  const d = v.sub(a, b).map(Math.abs).sort();
  if (d[0] === 0 && d[1] === 1 && d[2] === 1) return 'edge';
  if (d[0] === 0 && d[1] === 0 && d[2] === 2) return 'point';
  return 'none';
}

// Agents (decided): tetrahedra. An agent sits in the gap between its supervisor and the
// supervisor's lead when they touch by an edge (shared agent, face contact with both);
// otherwise on a free face of the supervisor's octahedron.
// Skills (decided): half-size tetrahedra on the agent's free faces (4 per face).
export function growAgents(agents, team, allPeople) {
  const byId = Object.fromEntries(allPeople.map(p => [p.id, p]));
  const occupied = new Set();
  const out = [];
  const personFigs = team.figures;
  const octaOf = id => team.octaCentres.get(id);

  const touchesPeople = tet => personFigs.filter(f => contactType(f.solid, tet) === 'face').length;

  for (const a of agents) {
    const sup = octaOf(a.supervisedBy);
    if (!sup) continue;
    const lead = octaOf(byId[a.supervisedBy]?.reportsTo);
    let tet = null;
    if (lead && octaContact(sup, lead) === 'edge') {
      tet = tetrasBetween(sup, lead)
        .filter(t => !occupied.has(v.key(t.center)))
        .sort((x, y) => y.center[1] - x.center[1])[0] || null;
    }
    if (!tet) {
      const options = [];
      for (const s of [[1, 1, 1], [1, 1, -1], [-1, 1, 1], [-1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, -1, 1], [-1, -1, -1]]) {
        const t = tetraOnOctaFace(sup, s);
        if (occupied.has(v.key(t.center))) continue;
        options.push({ t, score: -touchesPeople(t) * 10 + s[1] }); // prefer free, upward faces
      }
      options.sort((x, y) => y.score - x.score);
      tet = options[0]?.t;
    }
    if (!tet) continue;
    occupied.add(v.key(tet.center));
    out.push({ id: a.id, type: 'agent', order: 2, solid: tet });

    // skills on free faces
    const freeFaces = tet.faces.filter(f => !personFigs.some(p => {
      const keys = new Set(p.solid.verts.map(v.key));
      return f.verts.every(i => keys.has(v.key(tet.verts[i])));
    }));
    const slots = [];
    for (const f of freeFaces) {
      const subs = subdivideTriangle(f.verts.map(i => tet.verts[i]));
      slots.push(subs[0], subs[1], subs[2], subs[3]);
    }
    (a.skills || []).slice(0, slots.length).forEach((name, i) => {
      out.push({ id: `${a.id}::skill::${i}`, type: 'skill', order: 3, name, parent: a.id, solid: tetraOnTriangle(slots[i], tet.center) });
    });
  }
  return out;
}

// ---------------- technical organism: truncated octahedra on a BCC lattice ----------------

const CORE_TYPES = new Set(['Backend', 'Data', 'Infrastructure']);

export function growTech(components) {
  const byId = Object.fromEntries(components.map(c => [c.id, c]));
  const core = components.filter(c => CORE_TYPES.has(c.type));
  const coreIds = new Set(core.map(c => c.id));
  const calls = (a, b) => (byId[a]?.calls || []).includes(b);
  // decided: service + its data store = face (hexagon); service calls service / infrastructure = square
  const want = (a, b) => {
    if (!(calls(a, b) || calls(b, a))) return null;
    return (byId[a].type === 'Data' || byId[b].type === 'Data') ? 'hex' : 'square';
  };
  const related = (a, b) => coreIds.has(a) && coreIds.has(b) && want(a, b) !== null;

  const placed = new Map();
  const unplaced = [...core];
  unplaced.sort((a, b) => core.filter(x => related(x.id, b.id)).length - core.filter(x => related(x.id, a.id)).length);
  const seed = unplaced.shift();
  placed.set(seed.id, [0, 0, 0]);

  while (unplaced.length) {
    const m = pickNext(unplaced, new Set(placed.keys()), related);
    unplaced.splice(unplaced.indexOf(m), 1);
    const used = new Set([...placed.values()].map(v.key));
    const cand = new Map();
    for (const c of placed.values()) for (const o of [...TO_HEX_NEIGHBOURS, ...TO_SQUARE_NEIGHBOURS]) {
      const p = v.add(c, o);
      if (!used.has(v.key(p))) cand.set(v.key(p), p);
    }
    let best = null, bestScore = -Infinity;
    for (const p of cand.values()) {
      let s = 0;
      for (const [qid, q] of placed) {
        const ct = toContact(p, q);
        const w = want(m.id, qid);
        if (w === 'hex') s += ct === 'hex' ? 6 : ct === 'square' ? 3 : -2;
        else if (w === 'square') s += ct === 'square' ? 5 : ct === 'hex' ? 3 : -2;
        else s += ct === 'none' ? 0 : -2;
      }
      s -= Math.abs(p[1]) * FLATTEN * 0.5 + v.len(p) * 0.01;
      if (s > bestScore) { bestScore = s; best = p; }
    }
    placed.set(m.id, best);
  }

  const figures = core.map(c => ({ id: c.id, type: 'component', order: 1, solid: truncatedOctahedron(placed.get(c.id)) }));

  // Frontends (decided): small cubes touching the API gateway with one vertex (point contact).
  const gateway = figures.find(f => f.id === 'gateway') || figures[0];
  const takenVerts = new Set();
  const others = figures.filter(f => f !== gateway).map(f => f.solid.center);
  for (const fe of components.filter(c => c.type === 'Frontend')) {
    let best = null, bestScore = -Infinity;
    for (const p of gateway.solid.verts) {
      if (takenVerts.has(v.key(p))) continue;
      const dir = v.norm(v.sub(p, gateway.solid.center));
      const tip = v.add(p, v.mul(dir, 1.2));
      const clearance = Math.min(...others.map(o => v.len(v.sub(tip, o))), 99);
      const spread = Math.min(...[...takenVerts].map(k => v.len(v.sub(p, k.split(',').map(Number)))), 99);
      const s = clearance + spread * 0.6 + dir[1] * 0.3;
      if (s > bestScore) { bestScore = s; best = p; }
    }
    if (!best) break;
    takenVerts.add(v.key(best));
    const dir = v.sub(best, gateway.solid.center);
    figures.push({ id: fe.id, type: 'component', order: 1, solid: cubeOnVertex(best, dir, 1.15) });
  }
  return { figures };
}

function toContact(a, b) {
  const d = v.sub(a, b).map(Math.abs).sort();
  if (d[0] === 2 && d[1] === 2 && d[2] === 2) return 'hex';
  if (d[0] === 0 && d[1] === 0 && d[2] === 4) return 'square';
  return 'none';
}

// Third-party services (decided): separate organisms (cuboctahedra) linked by lines,
// with their own components (endpoints) as tetrahedra on the triangle faces.
export function growThirdParty(component, endpoints) {
  const scale = 1.25;
  const body = cuboctahedron([0, 0, 0], scale);
  const figs = [{ id: component.id, type: 'component', order: 1, solid: body }];
  const tris = body.faces.filter(f => f.verts.length === 3)
    .sort((a, b) => b.normal[1] - a.normal[1]); // upper faces first
  endpoints.slice(0, tris.length).forEach((e, i) => {
    figs.push({ id: e.id, type: 'endpoint', order: 2, parent: component.id, solid: tetraOnTriangle(tris[i].verts.map(k => body.verts[k]), body.center) });
  });
  return { figures: figs };
}
