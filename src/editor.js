// Edit mode (experiment, branch feature/edit-mode).
// The 3D scene keeps working as usual: hover, click, select / unselect.
// While edit mode is on, the right panel shows the visual parameters of whatever is selected,
// grouped by state (Default / Hovered / Selected). Changes apply live.
// "Save as default" stores them for next sessions; "Factory reset" goes back to the code values
// in src/style.js (the factory settings).

import { STYLE, STYLE_DEFAULTS, getPath, applyOverrides, resetStyle, restyleTracked } from './style.js';
import { saveSettings } from './settings-store.js';

const STEPS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const SIZES = [0, 5, 8, 10, 13, 18, 22, 28, 35, 45, 60]; // edge thickness (tube radius) in thousandths; 0 = 1px hairline
const ORDER_NAME = { 1: 'all order-1 figures (people, services)', 2: 'all order-2 figures (agents…)', 3: 'all order-3 figures (skills…)' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toHex = n => '#' + Number(n).toString(16).padStart(6, '0');
const toNum = h => parseInt(h.slice(1), 16);
const layerKey = l => (l === 'thirdParty' ? 'tech' : l);
const LAYER_NAME = { people: 'people layer', tasks: 'tasks layer', tech: 'service layer' };

// ---------------------------------------------------------------- what each kind of element exposes
function figureSections(L, order) {
  const o = Math.min(order || 1, 3);
  return [
    ['Default', [
      { label: 'Lines', color: 'line', shared: 'all figures' },
      { label: 'Edge thickness', size: `weight.order${o}`, shared: ORDER_NAME[o] },
      { label: 'Surface', color: 'faceFill.color', opacity: 'faceFill.opacity', shared: 'all figures' },
    ]],
    ['Hovered', [
      { label: 'Line colour', color: `layerColors.${L}`, shared: LAYER_NAME[L] },
      { label: 'Surface', opacity: 'faceFill.active', fixedFrom: 'faceFill.color', shared: 'all figures' },
    ]],
    ['Selected', [
      { label: 'Line colour', color: `layerColors.${L}`, shared: LAYER_NAME[L] },
      { label: 'Surface', opacity: 'faceFill.selected', fixedFrom: 'faceFill.color', shared: 'all figures' },
      { label: 'Other elements', opacity: 'dimOpacity', hint: 'dimmed to' },
      { label: 'Its own links', color: 'link.color', opacity: 'link.highlightOpacity' },
      { label: 'Other links', opacity: 'link.fadedOpacity', fixedFrom: 'link.color' },
    ]],
  ];
}
function cardSections() {
  return [
    ['Default', [
      { label: 'Card surface', color: 'task.fill', opacity: 'task.fillOpacity' },
      { label: 'Edges', color: 'line', shared: 'all figures' },
      { label: 'Backlog edges', opacity: 'task.backlogOpacity', fixedFrom: 'line' },
      { label: 'Progress bar', color: 'task.progress' },
      { label: 'Blocked', color: 'link.blocked', shared: 'blocked links' },
      { label: 'Review mark', color: 'task.review' },
    ]],
    ['Hovered', [
      { label: 'Edge colour', color: 'layerColors.tasks', shared: LAYER_NAME.tasks },
    ]],
    ['Selected', [
      { label: 'Edge colour', color: 'layerColors.tasks', shared: LAYER_NAME.tasks },
      { label: 'Other elements', opacity: 'dimOpacity', hint: 'dimmed to' },
      { label: 'Its own links', color: 'link.color', opacity: 'link.highlightOpacity' },
      { label: 'Other links', opacity: 'link.fadedOpacity', fixedFrom: 'link.color' },
    ]],
  ];
}
function ringSections(key) {
  const L = layerKey(key);
  return [
    ['Default', [
      { label: 'Ring line', color: 'space.planeColor', opacity: 'space.ringOpacity', shared: 'all layer rings' },
      { label: 'Hexagonal volume', color: 'space.boundsColor', opacity: 'space.boundsOpacity' },
    ]],
    ['Hovered', [
      { label: 'Surface', opacity: 'space.surfaceOpacity', fixed: 0xffffff, hint: 'at once', shared: 'all layer rings' },
      { label: 'Ring colour', color: `layerColors.${L}`, hint: 'after 1.5 s', shared: LAYER_NAME[L] },
    ]],
    ['Selected (filter on)', [
      { label: 'Ring colour', color: `layerColors.${L}`, shared: LAYER_NAME[L] },
    ]],
  ];
}
function sceneSections() {
  return [
    ['Default', [
      { label: 'Background', color: 'background' },
      { label: 'Glass panels', color: 'background', opacity: 'panel.opacity' },
      { label: 'Links', color: 'link.color', opacity: 'link.opacity' },
      { label: 'Blocked links', color: 'link.blocked' },
      { label: 'Contact threads', color: 'thread.color', opacity: 'thread.opacity' },
      { label: 'Free lattice dots', color: 'space.freeDot' },
      { label: 'Occupied corner dots', color: 'space.occupiedDot' },
      { label: 'Projection lines', color: 'space.projection', opacity: 'space.projectionOpacity' },
    ]],
    ['Hovered', [
      { label: 'Links of the hovered element', opacity: 'link.highlightOpacity', fixedFrom: 'link.color' },
    ]],
    ['Selected', [
      { label: 'Other elements', opacity: 'dimOpacity', hint: 'dimmed to' },
      { label: 'Other links', opacity: 'link.fadedOpacity', fixedFrom: 'link.color' },
    ]],
  ];
}

const KIND_LABEL = { person: 'person', agent: 'AI agent', skill: 'AI skill', component: 'component', endpoint: 'endpoint', task: 'task card' };

export function setupEditor({ ui, loaded, describe, onApplied, onToggle }) {
  const button = document.getElementById('edit-toggle');
  const panel = document.getElementById('editor');
  let editing = false;
  let saved = { ...loaded.values };     // what is stored as the default
  let over = { ...loaded.values };      // what is on screen now
  let where = loaded.source;
  let target = null;                    // { kind, title, sub, sections }
  let confirmReset = null;

  const val = p => (p in over ? over[p] : getPath(STYLE_DEFAULTS, p));
  const dirty = () => JSON.stringify(sortObj(over)) !== JSON.stringify(sortObj(saved));
  function sortObj(o) { return Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b))); }

  function apply() {
    resetStyle();
    applyOverrides(over);
    restyleTracked();
    onApplied();
    renderRows();
    renderFooter();
    button.classList.toggle('unsaved', dirty());
  }
  function set(p, v) {
    if (v === getPath(STYLE_DEFAULTS, p)) delete over[p]; else over[p] = v;
    apply();
  }

  // ---- target from the scene
  function targetFor(f) {
    if (!f) return { kind: 'scene', title: 'Scene', sub: 'Click any element to edit it · empty space = whole scene', sections: sceneSections() };
    const d = describe(f);
    if (f.isCard) return { kind: 'task', title: d.title, sub: 'task card · tasks layer', sections: cardSections() };
    const L = layerKey(f.organism.layer);
    return { kind: f.type, title: d.title, sub: `${KIND_LABEL[f.type] || f.type} · ${LAYER_NAME[L]}`, sections: figureSections(L, f.order) };
  }
  function show(t) {
    target = t;
    renderPanel();
  }

  // ---- rendering
  let rows = [];
  function renderPanel() {
    if (!editing || !target) { panel.hidden = true; return; }
    rows = [];
    const sec = target.sections.map(([title, items], si) => `
      <section class="ed-sec"><h3>${esc(title)}</h3>${items.map((it, ri) => {
        const id = `ed-${si}-${ri}`; rows.push({ id, it });
        return `<div class="ed-row" id="${id}">
          <div class="ed-head"><span class="chip"><i></i></span><span class="ed-name">${esc(it.label)}${it.hint ? ` <em>${esc(it.hint)}</em>` : ''}</span>
            ${it.color ? `<input type="color" aria-label="${esc(it.label)} colour"><input class="hex" aria-label="${esc(it.label)} hex" maxlength="7" spellcheck="false">` : ''}
            <button class="ed-reset" type="button" title="Back to factory value" aria-label="Reset ${esc(it.label)}">↺</button></div>
          ${it.opacity ? `<div class="steps" role="group" aria-label="${esc(it.label)} opacity">${STEPS.map(s => `<button type="button" data-v="${s}" aria-pressed="false">${s}</button>`).join('')}<span class="pct"></span></div>` : ''}
          ${it.size ? `<div class="steps sizes" role="group" aria-label="${esc(it.label)}">${SIZES.map(s => `<button type="button" data-v="${s}" aria-pressed="false">${s || '1px'}</button>`).join('')}</div>` : ''}
          ${it.shared ? `<div class="ed-shared">shared with ${esc(it.shared)}</div>` : ''}
        </div>`;
      }).join('')}</section>`).join('');
    panel.innerHTML = `
      <div class="bar"><span>EDIT / ${esc(target.kind.toUpperCase())}</span><span class="ed-where"></span></div>
      <div class="ed-body"><h2>${esc(target.title)}</h2><p class="ed-sub">${esc(target.sub)}</p>${sec}</div>
      <div class="ed-foot"><div class="ed-status"></div>
        <div class="ed-actions"><button type="button" class="ed-btn primary" data-act="save">Save as default</button>
        <button type="button" class="ed-btn" data-act="discard">Discard</button>
        <button type="button" class="ed-btn" data-act="factory">Factory reset</button></div></div>`;
    panel.hidden = false;
    for (const r of rows) wireRow(r);
    panel.querySelector('[data-act=save]').addEventListener('click', save);
    panel.querySelector('[data-act=discard]').addEventListener('click', () => { over = { ...saved }; apply(); });
    panel.querySelector('[data-act=factory]').addEventListener('click', factory);
    renderRows(); renderFooter();
  }
  function wireRow({ id, it }) {
    const row = document.getElementById(id);
    if (it.color) {
      row.querySelector('input[type=color]').addEventListener('input', e => set(it.color, toNum(e.target.value)));
      row.querySelector('.hex').addEventListener('change', e => {
        const x = e.target.value.trim().replace(/^#?/, '#');
        if (/^#[0-9a-f]{6}$/i.test(x)) set(it.color, toNum(x)); else renderRows();
      });
    }
    if (it.opacity) row.querySelectorAll('.steps button').forEach(b => b.addEventListener('click', () => set(it.opacity, Number(b.dataset.v) / 100)));
    if (it.size) row.querySelectorAll('.steps button').forEach(b => b.addEventListener('click', () => set(it.size, Number(b.dataset.v) / 1000)));
    row.querySelector('.ed-reset').addEventListener('click', () => { [it.color, it.opacity, it.size].forEach(p => p && delete over[p]); apply(); });
  }
  function renderRows() {
    for (const { id, it } of rows) {
      const row = document.getElementById(id);
      if (!row) continue;
      const color = it.color ? val(it.color) : it.fixedFrom ? val(it.fixedFrom) : (it.fixed ?? 0x111111);
      const op = it.opacity ? val(it.opacity) : 1;
      row.querySelector('.chip i').style.background = `${toHex(color)}${Math.round(op * 255).toString(16).padStart(2, '0')}`;
      if (it.color) {
        row.querySelector('input[type=color]').value = toHex(color);
        const hex = row.querySelector('.hex'); if (document.activeElement !== hex) hex.value = toHex(color);
      }
      if (it.opacity) {
        const pct = Math.round(op * 100);
        row.querySelectorAll('.steps button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === pct)));
        row.querySelector('.pct').textContent = `${pct}%`;
      }
      if (it.size) {
        const k = Math.round(val(it.size) * 1000);
        row.querySelectorAll('.steps button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.v) === k)));
        const h = Math.max(1, Math.round(k / 5)), chip = row.querySelector('.chip i'); // line preview, height ~ thickness
        chip.style.background = toHex(val('line'));
        chip.style.inset = `${(20 - h) / 2}px 3px`;
      }
      const changed = [it.color, it.opacity, it.size].some(p => p && p in over);
      row.classList.toggle('changed', changed);
    }
  }
  function renderFooter() {
    const st = panel.querySelector('.ed-status');
    if (!st) return;
    const n = Object.keys(over).length;
    st.textContent = dirty() ? 'unsaved changes' : n ? `saved · ${n} value${n === 1 ? '' : 's'} differ from factory` : 'factory settings';
    st.classList.toggle('warn', dirty());
    panel.querySelector('.ed-where').textContent = where === 'shared' ? 'default for everyone' : 'this browser';
    const fb = panel.querySelector('[data-act=factory]');
    fb.textContent = confirmReset ? 'Confirm factory reset' : 'Factory reset';
    fb.classList.toggle('danger', !!confirmReset);
    panel.querySelector('[data-act=discard]').disabled = !dirty();
    panel.querySelector('[data-act=save]').disabled = !dirty();
  }

  // ---- actions
  async function save() {
    const st = panel.querySelector('.ed-status'); if (st) st.textContent = 'saving…';
    where = await saveSettings({ ...over });
    saved = { ...over };
    apply();
  }
  function factory() {
    if (!confirmReset) {
      confirmReset = setTimeout(() => { confirmReset = null; renderFooter(); }, 3000);
      renderFooter();
      return;
    }
    clearTimeout(confirmReset); confirmReset = null;
    over = {};
    apply(); // live; "Save as default" makes it stick
  }

  // ---- edit mode on / off
  function setEditing(on) {
    editing = on;
    button.setAttribute('aria-pressed', String(on));
    document.body.classList.toggle('editing', on);
    onToggle(on);
    if (on) show(targetFor(ui.getSelected()));
    else panel.hidden = true;
  }
  button.addEventListener('click', () => setEditing(!editing));

  return {
    get editing() { return editing; },
    onSelect(f) { if (editing) show(targetFor(f)); },
    onRing(r) { if (editing) show({ kind: 'layer ring', title: r.label, sub: 'hexagon ring of this layer', sections: ringSections(r.key) }); },
  };
}
