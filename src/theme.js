// Interface themes (2026-12-16). "light" = the original look. "green" = dark green gradient
// (from Artem's reference image) with every dark colour inverted to a light one.
// The choice is remembered in this browser. index.html sets data-theme on <html> before
// anything draws, so the page never flashes the wrong background.

export const THEME_KEY = 'ngui-theme';

// STYLE values replaced in the green theme (paths as in style.js)
export const GREEN = {
  background: 0x163a30,            // base green; the gradient itself is CSS (body background)
  line: 0xeef3ef,                  // figure edges, card borders
  'thread.color': 0xdfe9e3,
  'link.color': 0xe6efe9,
  'faceFill.color': 0xffffff,
  'faceFill.opacity': 0.08,        // frosted glass faces (70% white hides the white lines here)
  'faceFill.active': 0.24,
  'task.fillOpacity': 0.2,         // cards stay glassy on green (light theme: 70%)
  'task.line.todo': 0xc9c4b8,      // status lines, lighter to read on green
  'task.line.progress': 0xffc04d,
  'task.line.review': 0xb99cff,
  'task.line.done': 0x7fe0a0,
  'task.line.blocked': 0xff8a7a,
  'space.boundsColor': 0x6f9184,
  'space.planeColor': 0x5f8276,
  'space.freeDot': 0x7fa094,
  'space.occupiedDot': 0xeef3ef,
  'space.projection': 0x6f9184,
  'space.surfaceOpacity': 0.12,    // hovered layer surface: faint white, not a bright sheet
  label: 0xb9cdc4,                 // 3D text labels
  'layerColors.people': 0x5fd6c8,  // lighter shades so they read on dark green
  'layerColors.tasks': 0xff6fa8,
  'layerColors.tech': 0x86adff,
  'layerColors.skills': 0xffc06b,
};

// ?theme=green|light in the address wins (works even where browser storage is blocked), then the saved choice
export function currentTheme() {
  const q = new URLSearchParams(location.search).get('theme');
  if (q === 'green' || q === 'light') return q;
  try { return localStorage.getItem(THEME_KEY) === 'green' ? 'green' : 'light'; } catch { return 'light'; }
}

// One click: remember the choice and redraw the page in the other theme
export function switchTheme() {
  const next = currentTheme() === 'green' ? 'light' : 'green';
  try { localStorage.setItem(THEME_KEY, next); } catch {}
  const url = new URL(location.href);
  url.searchParams.set('theme', next);
  location.replace(url);
}
