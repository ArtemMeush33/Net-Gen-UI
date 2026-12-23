// Project types used to test the forms. Each has a different SHAPE of structure, not only a different size.
// organs: [name, parent]   parent = the organ it belongs to (null = straight to the core)
// deps: extra links between organs (by index)   addons: organ index each third-party service plugs into
// people: how many of each side   work: number of processes per side, spread over the organs
// needs: how much each metric matters for this type, 0-3 (a judgement, edit freely)
const list = (names, parent = null) => names.map(n => [n, parent]);
const chain = names => names.map((n, i) => [n, i ? i - 1 : null]);

export const PROJECTS = [
  { id: 'site', name: 'Marketing website', shape: 'Flat', about: 'A few equal parts, few people.',
    organs: list(['Home', 'Product pages', 'Blog', 'Contact form', 'CMS']), deps: [[0, 1], [2, 4], [1, 4]],
    addons: [3, 0], people: { business: 2, user: 1, ai: 1 }, work: { business: 3, user: 1, ai: 2 },
    needs: { visible: 3, lines: 1, trace: 2, near: 1, order: 0, sides: 2, grow: 1 } },
  { id: 'app', name: 'Product app', shape: 'Hub', about: 'Several services around one gateway.',
    organs: [['API gateway', null], ['Web app', 0], ['Mobile app', 0], ['Orders', 0], ['Payments', 0], ['Delivery', 0], ['Menu', 0], ['Sign-in', 0], ['Notifications', 3], ['Database', 0]],
    deps: [[3, 4], [3, 5], [3, 9], [6, 9], [7, 9], [5, 8]], addons: [4, 5, 8, 8, 2],
    people: { business: 3, user: 3, ai: 2 }, work: { business: 4, user: 3, ai: 5 },
    needs: { visible: 3, lines: 2, trace: 3, near: 2, order: 1, sides: 2, grow: 2 } },
  { id: 'market', name: 'Marketplace', shape: 'Hub with many satellites', about: 'Depends on many third-party services.',
    organs: [['Catalog', null], ['Search', 0], ['Listings', 0], ['Cart', null], ['Checkout', 3], ['Payouts', 4], ['Shipping', 4], ['Returns', 6], ['Sellers', null], ['Reviews', 8], ['Messaging', 8], ['Fraud checks', 4]],
    deps: [[1, 2], [2, 8], [3, 0], [5, 8], [11, 5], [9, 0]], addons: [4, 4, 5, 6, 6, 6, 1, 10, 10, 11, 8, 0],
    people: { business: 4, user: 4, ai: 2 }, work: { business: 5, user: 4, ai: 5 },
    needs: { visible: 2, lines: 2, trace: 2, near: 2, order: 0, sides: 3, grow: 3 } },
  { id: 'platform', name: 'Enterprise platform', shape: 'Dense network', about: 'Many services that depend on each other.',
    organs: [...['Identity', 'Billing', 'Customers', 'Orders', 'Analytics', 'Operations'].map(n => [n, null]),
      ...Array.from({ length: 18 }, (_, i) => [['Sign-in', 'Invoices', 'Profiles', 'Pricing', 'Events', 'Monitoring', 'Roles', 'Tax', 'Support', 'Stock', 'Reports', 'Deploys', 'Audit', 'Ledger', 'Consent', 'Fulfilment', 'Forecasts', 'Alerts'][i], i % 6])],
    deps: [[0, 2], [1, 3], [2, 3], [3, 4], [4, 5], [0, 5], [6, 8], [7, 9], [9, 15], [10, 16], [11, 23], [13, 19], [15, 21], [12, 18], [8, 14], [21, 10], [1, 2], [19, 16]],
    addons: [0, 1, 1, 7, 8, 10, 11, 14, 21, 22], people: { business: 5, user: 4, ai: 5 }, work: { business: 8, user: 5, ai: 11 },
    needs: { visible: 3, lines: 3, trace: 2, near: 3, order: 1, sides: 1, grow: 3 } },
  { id: 'flow', name: 'Approval workflow', shape: 'Chain', about: 'Steps in strict order, many people.',
    organs: chain(['Request', 'Check', 'Legal review', 'Budget review', 'Approval', 'Contract', 'Onboarding', 'Archive']), deps: [[2, 4], [3, 5]],
    addons: [5, 7], people: { business: 6, user: 3, ai: 1 }, work: { business: 8, user: 3, ai: 2 },
    needs: { visible: 2, lines: 2, trace: 2, near: 1, order: 3, sides: 2, grow: 1 } },
  { id: 'data', name: 'Data and AI pipeline', shape: 'Chain with branches', about: 'Data moves in stages, AI does most of the work.',
    organs: [['Sources', null], ['Collect', 0], ['Clean', 1], ['Store', 2], ['Features', 3], ['Training', 4], ['Evaluation', 5], ['Model API', 6], ['Dashboards', 3], ['Quality checks', 2], ['Monitoring', 7]],
    deps: [[10, 5], [9, 3], [6, 4]], addons: [0, 0, 1, 3, 7], people: { business: 2, user: 2, ai: 5 }, work: { business: 2, user: 2, ai: 9 },
    needs: { visible: 2, lines: 2, trace: 2, near: 2, order: 3, sides: 1, grow: 2 } },
  { id: 'org', name: 'Organisation', shape: 'Tree', about: 'Departments and teams on three levels.',
    organs: [...['Product', 'Technology', 'Operations', 'Sales'].map(n => [n, null]),
      ['Design', 0], ['Research', 0], ['Product management', 0], ['Frontend', 1], ['Backend', 1], ['Platform', 1], ['Support', 2], ['Finance', 2], ['HR', 2], ['Marketing', 3], ['Accounts', 3], ['Partners', 3], ['Design system', 4], ['Security', 9], ['Payroll', 11], ['Events', 13]],
    deps: [[4, 7], [6, 8]], addons: [18], people: { business: 14, user: 4, ai: 2 }, work: { business: 14, user: 3, ai: 3 },
    needs: { visible: 2, lines: 2, trace: 1, near: 3, order: 3, sides: 1, grow: 2 } },
  { id: 'system', name: 'Design system', shape: 'Layers', about: 'Small parts build bigger parts, with a lot of reuse.',
    organs: [['Tokens', null], ['Colour', 0], ['Type', 0], ['Spacing', 0], ['Button', 1], ['Input', 1], ['Icon', 1], ['Label', 2], ['Link', 2], ['Card', 3], ['Grid', 3], ['Form', 5], ['Menu', 8], ['Table', 10], ['Dialog', 9], ['Sign-in page', 11], ['Dashboard page', 13]],
    deps: [[2, 4], [3, 4], [2, 5], [3, 5], [4, 11], [7, 11], [4, 14], [6, 12], [6, 4], [9, 16], [12, 16], [4, 15], [7, 13]],
    addons: [0, 6], people: { business: 3, user: 4, ai: 2 }, work: { business: 4, user: 4, ai: 4 },
    needs: { visible: 2, lines: 3, trace: 1, near: 3, order: 3, sides: 1, grow: 2 } },
];

// Turns the short description above into a full graph
export function expand(p) {
  const organs = p.organs.map(([name, parent], i) => ({ i, name, parent }));
  organs.forEach(o => { o.level = o.parent === null ? 0 : organs[o.parent].level + 1; });
  const links = [...organs.filter(o => o.parent !== null).map(o => [o.parent, o.i]), ...p.deps];
  const people = [];
  for (const role of ['business', 'user', 'ai']) for (let k = 0; k < p.people[role]; k++) people.push({ role, k, n: p.people[role] });
  const processes = []; let o = 0;
  for (const role of ['business', 'user', 'ai']) {
    const team = people.map((x, i) => [x, i]).filter(x => x[0].role === role).map(x => x[1]);
    for (let k = 0; k < p.work[role]; k++) { processes.push({ person: team[k % team.length], organ: o % organs.length }); o += 1; }
  }
  return { ...p, organs, links, people, processes, addons: p.addons.map((organ, k) => ({ organ, k })) };
}

// The same project after it grows by half: every new organ joins an existing one (a chain gets longer at its end)
export function grown(p) {
  const n = p.organs.length, add = Math.ceil(n / 2), organs = p.organs.slice();
  for (let k = 0; k < add; k++) organs.push([`New ${k + 1}`, p.shape === 'Chain' ? organs.length - 1 : (k * 2 + 1) % n]);
  return { ...p, organs };
}
