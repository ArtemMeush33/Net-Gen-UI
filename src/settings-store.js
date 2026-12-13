// Where View settings live.
// - On claude.ai (artifact page): the artifact's shared database, document "settings/view".
//   Saving there overwrites the defaults for everyone who opens the page.
// - Anywhere else (GitHub Pages, local server): this browser's localStorage.
// Values are stored as [{ p: "path.in.STYLE", v: value }] because paths contain dots.

const DOC = 'settings/view';
const LOCAL_KEY = 'ngui-style-overrides';

let dbPromise = null;
function getDb() {
  if (!dbPromise) {
    const use = window.claude?.use;
    dbPromise = use
      ? Promise.race([use('db').catch(() => null), new Promise(r => setTimeout(() => r(null), 5000))])
      : Promise.resolve(null);
  }
  return dbPromise;
}

const toList = obj => Object.entries(obj).map(([p, v]) => ({ p, v }));
const toObj = list => Object.fromEntries((Array.isArray(list) ? list : []).filter(x => x && typeof x.p === 'string').map(x => [x.p, x.v]));

function readLocal() {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}') || {}; } catch { return {}; }
}

// -> { source: 'shared' | 'browser', values: { path: value } }
export async function loadSettings() {
  const db = await getDb();
  if (db) {
    try {
      const snap = await Promise.race([db.doc(DOC).get(), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 5000))]);
      return { source: 'shared', values: snap.exists ? toObj(snap.data()?.values) : {} };
    } catch { /* fall through to the browser copy */ }
  }
  return { source: 'browser', values: readLocal() };
}

// -> 'shared' when saved for everyone, 'browser' when only this browser could keep it
export async function saveSettings(values) {
  const db = await getDb();
  if (db) {
    try {
      await db.doc(DOC).set({ values: toList(values), updatedAt: new Date().toISOString() });
      return 'shared';
    } catch { /* e.g. a viewer without write access */ }
  }
  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(values)); } catch {}
  return 'browser';
}
