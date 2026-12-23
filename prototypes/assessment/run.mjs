// Recalculate all scores:  node prototypes/assessment/run.mjs
import { writeFileSync } from 'node:fs';
import { PROJECTS } from './projects.js';
import { FORM_NAMES } from './layouts.js';
import { METRICS, assess } from './metrics.js';
const out = {};
for (const p of PROJECTS) { out[p.id] = {}; for (const f of FORM_NAMES) out[p.id][f] = assess(f, p); }
// Trust check: how often each winner stays first when the weights are random (2,000 tries, repeatable)
let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const trust = {};
for (const p of PROJECTS) {
  const rows = FORM_NAMES.map(f => [f, out[p.id][f]]), best = rows.reduce((a, b) => b[1].score > a[1].score ? b : a)[0]; let win = 0;
  for (let i = 0; i < 2000; i++) {
    const w = Object.fromEntries(Object.keys(METRICS).map(m => [m, rnd()]));
    const val = r => { let a = 0, b = 0; for (const m in w) if (r[1].metrics[m] !== null) { a += r[1].metrics[m] * w[m]; b += w[m]; } return a / b; };
    if (rows.reduce((a, b) => val(b) > val(a) ? b : a)[0] === best) win++;
  }
  trust[p.id] = { best, stays: Math.round(win / 20) };
}
writeFileSync(new URL('./results.json', import.meta.url), JSON.stringify({ scores: out, trust }));
const pad = (s, n = 10) => String(s).padEnd(n);
console.log(pad('', 24) + FORM_NAMES.map(f => pad(f)).join(''));
for (const p of PROJECTS) console.log(pad(p.name, 24) + FORM_NAMES.map(f => pad(out[p.id][f].score)).join(''));
console.log('\naverage per metric');
for (const m in METRICS) console.log(pad(m, 24) + FORM_NAMES.map(f => { const v = PROJECTS.map(p => out[p.id][f].metrics[m]).filter(x => x !== null); return pad(Math.round(v.reduce((a, b) => a + b) / v.length)); }).join(''));
console.log('\nwinner stays first with random weights');
for (const p of PROJECTS) console.log(pad(p.name, 24) + trust[p.id].best + ' ' + trust[p.id].stays + '%');
