// People stand on the gallery (triforium), one level above the processes.
// Nave, N side = business. Nave, S side = customers. Around the choir = the team that builds the project.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { V } from './plan.js';

export const PLACES = [ // data groups -> place in the building
  { id: 'group-business', name: 'Business', groups: ['Stakeholders'], side: -1, description: 'People who own the goals and decide what is built.' },
  { id: 'group-customers', name: 'Customers', groups: ['Clients and users'], side: 1, description: 'People who use the product.' },
  { id: 'group-team', name: 'Dev team', groups: ['Development team', 'Contractors'], side: 0, description: 'People who build the project. Each stands in front of the part they work on.' },
];

export function layoutPeople(data, plan) {
  const G = CONFIG.gallery, r = CONFIG.nave.half + G.width / 2;
  const partOf = id => data.components.find(c => c.id === id)?.part;
  const people = [];
  for (const place of PLACES) {
    const own = data.people.filter(p => place.groups.includes(p.group))
      .map(p => ({ id: p.id, kind: 'person', data: p, group: place.id, parts: [...new Set([...p.worksOn, ...p.uses].map(partOf).filter(Boolean))] }));
    if (place.side) { // one group stays together, one person per column, in the middle of the nave
      const columns = plan.rows.filter(z => z > plan.naveEnd && z < plan.front);
      const first = Math.max(0, Math.floor((columns.length - own.length) / 2));
      own.forEach((p, i) => { p.at = V(place.side * r, G.y, columns[Math.min(first + i, columns.length - 1)]); });
      place.at = V(place.side * (r + 0.4), G.y + 2.7, (own[0].at.z + own.at(-1).at.z) / 2);
    } else { // each person in front of a part they work on; people with the fewest parts choose first
      const taken = data.parts.map(() => []);
      for (const p of [...own].sort((a, b) => a.parts.length - b.parts.length)) {
        const options = (p.parts.length ? p.parts : data.parts.map(x => x.id)).map(id => data.parts.findIndex(x => x.id === id));
        taken[options.reduce((best, i) => taken[i].length < taken[best].length ? i : best)].push(p);
      }
      taken.forEach((list, i) => list.forEach((p, k) => {
        const { dir, foot } = plan.places[i];
        p.at = foot(r).addScaledVector(V(-dir.z, 0, dir.x), (k - (list.length - 1) / 2) * 1.1).setY(G.y);
      }));
      place.at = plan.around(r, 90, G.y + 2.7);
    }
    place.members = own.map(p => p.id);
    people.push(...own);
  }
  return people;
}
