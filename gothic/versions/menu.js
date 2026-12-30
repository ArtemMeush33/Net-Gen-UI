// Version menu of Cathedral prot 1. It only opens frozen copies to look at; it never changes the current version.
// The last line is the current version: it lives in gothic/ itself. The others live in versions/<number>/.
const VERSIONS = [
  [1, '24 Dec', 'First rose window'],
  [2, '24 Dec', 'Transparent skeleton'],
  [3, '27 Dec', 'White, simple rose'],
  [4, '27 Dec', 'New construction'],
  [5, '30 Dec', 'Open top'],
];
const latest = VERSIONS.at(-1)[0];
const shown = Number(location.pathname.match(/versions\/(\d+)\//)?.[1] ?? latest);
const url = n => new URL(n === latest ? '../' : `./${n}/`, import.meta.url).href;

const style = document.createElement('style');
style.textContent = `
  #versions { position: fixed; z-index: 5; right: 16px; top: calc(12px + env(safe-area-inset-top, 0px)); display: flex; align-items: center; gap: 10px; font: 13px/1.4 ui-monospace, Menlo, Consolas, monospace; color: #8a919b; }
  #versions select { font: inherit; min-height: 44px; max-width: 350px; padding: 0 10px; background: #0f1216; color: #eceef1; border: 1px solid #39404a; cursor: pointer; }
  #versions select:hover { border-color: #eceef1; }
  #versions select:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
  @media (max-width: 700px) { #versions { left: 16px; } #versions select { flex: 1; min-width: 0; max-width: none; } #info { top: calc(68px + env(safe-area-inset-top, 0px)) !important; } }`;
document.head.append(style);

const box = document.createElement('div'), select = document.createElement('select');
box.id = 'versions';
select.setAttribute('aria-label', 'Version');
for (const [n, date, name] of [...VERSIONS].reverse()) select.add(new Option(`v${n} ${date}: ${name}${n === latest ? ' (latest)' : ''}`, n, n === shown, n === shown));
select.onchange = () => { location.href = url(Number(select.value)); };
if (shown !== latest) box.append('Preview');
box.append(select);
document.body.append(box);
addEventListener('pageshow', () => { select.value = shown; }); // after the Back button
