// All visual parameters in one place. Change values here to restyle the whole scene.
// Values marked "decided" were agreed with Artem; do not change them without asking.

export const STYLE = {
  background: 0xf4f3f0,          // decided: light background
  line: 0x111111,                 // decided: black lines
  label: 0x555555,                // 3D text labels (status counts, group names)
  hover: 0xff6a00,                // hover / highlight colour
  dimOpacity: 0.084,              // opacity of everything outside the selection (2026-12-16: 30% more see-through, was 0.12)

  // Line weight shows the order of a figure (decided).
  // Order 1 = main figures (person octahedron, service), order 2 = agent, order 3 = skill (sphere).
  weight: {
    // 2026-12-16: edge widths in screen pixels (same at any zoom); was tube radius in world units
    order1: 2,
    order2: 2,
    order3: 2,
  },

  // Rounded face frames (decided): every face is its own closed frame with rounded corners,
  // inset towards the face centre, so a double bar appears where two faces meet.
  frame: {
    insetOrder1: 0.045,  // how far each face frame is pulled in from its true edges
    insetOrder2: 0.03,
    insetOrder3: 0.012,
    cornerRadius: 0.16,  // fraction of the shorter adjacent edge used for the corner curve
    cornerSteps: 6,      // points per rounded corner (higher = smoother, heavier)
    tubeRadial: 5,       // tube cross-section segments
  },

  faceFill: { color: 0xffffff, opacity: 0.7, active: 0.9, selected: 0.9 }, // white surface on every 3D object; active = hovered, selected = clicked

  shrink: 0.9,          // decided: every figure shrunk 10% around its centre (small gap between figures)
  spreadFactor: 1.7,    // how far an organism spreads apart when selected

  thread: { color: 0x111111, opacity: 0.55 },  // hairlines between shared contact vertices

  // Links between different organisms (decided: smooth curved arcs)
  link: {
    color: 0x111111,
    opacity: 0.22,
    highlightOpacity: 0.9,
    fadedOpacity: 0.08,  // links not touching the selected element
    arcLift: 0.35,       // arc height as a fraction of its length
    dash: 0.12, gap: 0.09,
    arrowSize: 0.09,
    doubleOffset: 0.06,  // decided: two-way relation = double line
    blocked: 0xd22b2b,   // decided: blocked tasks / blocked-by arcs are red
  },

  // Space around the figures (decided)
  space: {
    boundsColor: 0xb9b6ae,
    planeColor: 0xc9c6bf,
    freeDot: 0xa8a59e,     // free lattice slots (where the structure can still grow)
    occupiedDot: 0x111111, // occupied vertices
    dotSize: 3,            // px
    projection: 0xb9b6ae,  // projection lines to the floor + small square mark
    markSize: 0.08,
    ringGlow: 0.05,   // thickness of a layer ring when hovered / active
    ringHit: 0.32,    // invisible hover zone around a layer ring
    ringHoverDelay: 1500, // ms before a hovered ring turns into its bold coloured version + title
    ringFade: 0.3,        // seconds for the colour to fade in / out
    surfaceOpacity: 0.5, // white fill of a hovered layer surface
    boundsOpacity: 0.8,      // hexagonal volume lines
    ringOpacity: 0.95,       // layer ring line at rest
    projectionOpacity: 0.55, // projection lines to the floor
  },

  // One colour per interface layer: shown on a layer ring when hovered or filtered.
  // 2026-12-16: moved off green / purple so they don't clash with the task status colours below.
  layerColors: {
    tech: 0x2457c5,    // service body + third-party services (deeper blue)
    tasks: 0xc2185b,   // task stacks (magenta)
    people: 0x0f8f8a,  // people and agents (teal)
    skills: 0xd07a12,  // skills layer (amber), top of the schema
  },

  // Skills layer (2026-12-16): one sphere per skill on a flat hexagonal grid
  skill: {
    radius: 0.38,
    ghostOpacity: 0.2,  // equator circles of potential spheres between the groups (2026-12-16: 20% black)
    ghostWidth: 1,      // px
  },

  // Task cards (decided: stacks of thin cards, one stack per status)
  task: {
    cardW: 1.7, cardD: 1.05, cardH: 0.035, gap: 0.05,
    ringGap: 0.3,       // gap between neighbouring cards' inner edges; the ring grows with the task count
    ringMinRadius: 2.4, // default ring radius (decided 2026-12-15): never smaller; grows with more tasks
    fill: 0xffffff,     // card surface: plain white for every status (2026-12-16)
    fillOpacity: 0.7,   // 2026-12-16: all white surfaces 70%
    // Card surface colour by status (unused since 2026-12-16 evening: all cards are white)
    status: {
      todo: 0xe3e0d9,     // To Do: warm grey (Backlog uses it too, lighter)
      progress: 0xffd27a, // In Progress: amber
      review: 0xd9c6ff,   // Review / in test: lavender
      done: 0xbfe6c6,     // Done: mint green
      blocked: 0xffc4bd,  // Blocked: light red (border and bar stay red)
    },
    borderWeight: 0.012, // card border tube radius (2026-12-16: thinner than figures)
    borderCorner: 0.08,  // card corner rounding: half of frame.cornerRadius
    selectedShift: 0.1, // selected card: surface this much deeper and more saturated
    backlogOpacity: 0.55,
    progress: 0x111111, // (unused since 2026-12-16: the title bar takes the status colour)
    // Status line colours (2026-12-16): segment arcs under the cards and each card's title bar
    line: {
      todo: 0x8c877c,     // To Do / Backlog: warm grey
      progress: 0xe39a00, // In Progress: amber
      review: 0x7b4fd6,   // In testing (Review): violet
      done: 0x2e9e5b,     // Done: green
      blocked: 0xd93a2b,  // Blocked: red
    },
    review: 0x6d3fd0,   // review mark in the corner (was amber; now purple to match the review colour)
  },

  layerGap: 4.2,  // vertical distance between interface layers

  panel: { opacity: 0.28 }, // frosted glass panels: background opacity
};

// ---- overrides from the View settings page (view.html), stored by src/settings-store.js ----
export const STYLE_DEFAULTS = JSON.parse(JSON.stringify(STYLE));
export function getPath(obj, path) { return path.split('.').reduce((o, k) => o?.[k], obj); }
export function setPath(obj, path, val) {
  const keys = path.split('.'), last = keys.pop();
  const o = keys.reduce((x, k) => x?.[k], obj);
  if (o && last in o && typeof o[last] === typeof val) o[last] = val;
}
export function applyOverrides(values) {
  for (const [path, val] of Object.entries(values || {})) setPath(STYLE, path, val);
}

// Factory reset: put every value back to the code defaults above.
export function resetStyle() {
  const deep = (dst, src) => { for (const k of Object.keys(src)) { if (src[k] && typeof src[k] === 'object') deep(dst[k], src[k]); else dst[k] = src[k]; } };
  deep(STYLE, STYLE_DEFAULTS);
}

// ---- live restyling: materials register which STYLE values paint them ----
// track(material, color, opacity): each of color / opacity is a STYLE path ('link.color'),
// a function returning the value, or null to leave it alone. restyleTracked() re-applies all,
// so edits in the editor show up immediately without rebuilding the scene.
const TRACKED = [];
const resolve = x => (typeof x === 'function' ? x() : typeof x === 'string' ? getPath(STYLE, x) : x);
function applyTrack(t) {
  if (t.color != null) { const c = resolve(t.color); t.mat.color.setHex(c); t.mat.userData.baseColor = c; }
  if (t.opacity != null) { const o = resolve(t.opacity); t.mat.opacity = o; t.mat.userData.baseOpacity = o; }
}
export function track(mat, color = null, opacity = null) {
  const t = { mat, color, opacity };
  TRACKED.push(t);
  applyTrack(t);
  return mat;
}
export function restyleTracked() { TRACKED.forEach(applyTrack); }
