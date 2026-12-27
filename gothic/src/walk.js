// Overview: a guided walk from the entrance through the building, for people who see the project for the first time.
// Every stop = a camera place, a point to look at, the elements that light up, and a short text made from the data.
import { V } from './plan.js';
import { CONFIG } from './config.js';

const list = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

export function makeStops({ data, pipeline, plan, inputs, steps, people, places, supports }) {
  const ids = items => items.map(i => i.id), names = items => list(items.map(i => i.data.name));
  const { front, naveEnd, apse } = plan, G = CONFIG.gallery.y, half = CONFIG.nave.half;
  const group = id => places.find(p => p.id === id), of = id => people.filter(p => p.group === id);
  const business = group('group-business'), customers = group('group-customers'), team = group('group-team');
  const middle = (front + naveEnd) / 2;
  return [
    { title: data.meta.name, text: `${data.meta.description} The rose window shows its ${data.parts.length} parts.`,
      from: V(0, 6.5, front + 21), to: V(0, 7.6, front), ids: data.parts.map(p => p.id) },
    { title: 'Data comes in', text: `Each window is one data source: ${names(inputs)}.`,
      from: V(5.5, 4, front + 10), to: V(0, 4.2, front - 1), ids: ids(inputs) },
    { title: pipeline.name, text: `The data passes ${steps.length} steps: ${names(steps)}. What does not pass goes back and runs again.`,
      from: V(15, 5.5, middle + 7), to: V(0, 3.4, middle - 1), ids: [...ids(inputs), ...ids(steps), pipeline.output.id] },
    { title: business.name, text: `${business.description} ${names(of(business.id))} stand on the gallery, above the processes.`,
      from: V(half + 1.5, G + 3.5, business.at.z + 5), to: V(-half - 0.6, G + 1, business.at.z), ids: [business.id, ...business.members] },
    { title: customers.name, text: `${customers.description} ${names(of(customers.id))} stand opposite the business side.`,
      from: V(-half - 1.5, G + 3.5, customers.at.z + 5), to: V(half + 0.6, G + 1, customers.at.z), ids: [customers.id, ...customers.members] },
    { title: 'The project', text: `The core stands in the middle. Each chapel around it is one part: ${list(data.parts.map(p => p.name))}.`,
      from: V(0, 17, apse + 17), to: V(0, 0.5, apse - 1.5), ids: ['core', ...data.parts.map(p => p.id)] },
    { title: team.name, text: `${team.description} There are ${team.members.length} people.`,
      from: V(0, 15, apse + 18), to: V(0, G - 0.5, apse), ids: [team.id, ...team.members] },
    { title: 'Third-party services', text: `They stand outside and support the part that needs them: ${names(supports)}.`,
      from: V(0, 17, apse - 24), to: V(0, 1.5, apse), ids: [...ids(supports), ...new Set(supports.map(s => s.part))] },
  ];
}
