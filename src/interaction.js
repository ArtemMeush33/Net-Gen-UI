// Interaction (decided): every figure hoverable and clickable (mouse and touch).
// Hover: orange + info tag + related links highlighted.
// Select: the figure's organism spreads apart, hairline threads keep shared vertices linked,
//         the rest of the scene dims. A selected person pulls their task cards out of the ring.
// Tap the same figure or empty space to clear.

import * as THREE from 'three';
import { STYLE } from './style.js';


// A lifted task card slides out of the ring, away from its centre (2026-12-15, was: up)
const CARD_PULL = 0.6;
function pullOut(card) {
  const len = Math.hypot(card.base.x, card.base.z) || 1;
  card.target.x += card.base.x / len * CARD_PULL;
  card.target.z += card.base.z / len * CARD_PULL;
}
export function setupInteraction({ camera, renderer, figures, links, describe, onSelect, rings = [], onRingClick = () => {} }) {
  const ray = new THREE.Raycaster();
  const ptr = new THREE.Vector2();
  const hits = figures.map(f => f.hit);
  const tag = document.getElementById('tag');
  let hovered = null, selected = null, down = null, hoveredRing = null;

  // remember original opacities/colours so we can restore them
  for (const f of figures) {
    f.mats = f.isCard ? f.materials : [f.material, f.fillMaterial].filter(Boolean);
    f.mats.forEach(m => { m.userData.baseOpacity = m.opacity; m.userData.baseColor = m.color.getHex(); });
  }

  const linksOf = f => links.filter(l => l.meta.a === f.id || l.meta.b === f.id);

  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const visible = hits.filter(h => isVisible(h));
    const hit = ray.intersectObjects(visible, false)[0];
    if (hit) return { figure: hit.object.userData.figure };
    // no figure under the pointer: try the layer rings (their hover zone is wider than the line)
    const ringHit = ray.intersectObjects(rings.map(r => r.hit), false)[0];
    return ringHit ? { ring: ringHit.object.userData.ring } : {};
  }

  // Two-stage ring hover: stage 1 (immediate) darkens the line and shows surface dots;
  // stage 2 (after STYLE.space.ringHoverDelay) shows the bold coloured line and the layer title.
  let ringTimer = null, lastEv = null;
  function setRingHover(r, ev) {
    lastEv = ev;
    if (hoveredRing === r) { if (r && r.armed) { tag.style.display = 'block'; placeTag(ev); } return; }
    if (hoveredRing) { hoveredRing.hovered = hoveredRing.armed = false; hoveredRing.refresh(); }
    clearTimeout(ringTimer);
    hoveredRing = r || null;
    if (!r) return;
    r.hovered = true; r.refresh();
    renderer.domElement.style.cursor = 'pointer';
    ringTimer = setTimeout(() => { if (hoveredRing === r) { r.armed = true; r.refresh(); showRingTag(r, lastEv); } }, STYLE.space.ringHoverDelay);
  }
  function showRingTag(r, ev) {
    const sw = document.createElement('b');
    sw.textContent = r.label;
    sw.style.color = '#' + r.color.toString(16).padStart(6, '0');
    const hint = document.createElement('span');
    hint.textContent = r.active ? 'layer filter on · click to show all' : 'layer · click to show only this layer';
    tag.replaceChildren(sw, hint);
    tag.classList.add('dark'); // layer hint: black box, light grey text, title in the layer colour
    tag.style.display = 'block';
    placeTag(ev);
  }
  function placeTag(ev) {
    if (!ev) return;
    tag.style.left = `${ev.clientX + 14}px`;
    tag.style.top = `${ev.clientY + 14}px`;
  }

  function setHover(f, ev) {
    if (hovered && hovered !== f) paint(hovered, false);
    hovered = f;
    if (f) {
      paint(f, true);
      const d = describe(f);
      tag.replaceChildren(Object.assign(document.createElement('b'), { textContent: d.title }), Object.assign(document.createElement('span'), { textContent: d.subtitle }));
      tag.classList.remove('dark');
      tag.firstChild.style.color = f.layerColor !== undefined ? '#' + f.layerColor.toString(16).padStart(6, '0') : '';
      tag.style.display = 'block';
      placeTag(ev);
    } else {
      tag.style.display = 'none';
    }
    refreshLinks();
    renderer.domElement.style.cursor = f ? 'pointer' : 'grab';
  }

  function paint(f, on) {
    if (!on && f === selected) on = true; // the selected element keeps its group colour
    if (f.isCard) {
      // card border keeps one colour in every state (2026-12-16); only the selected surface changes
      // selected card: its status colour gets deeper and more saturated (hover alone only colours the border)
      const fill = f.object.children[0].material;
      fill.color.setHex(fill.userData.baseColor);
      if (on && f === selected) fill.color.offsetHSL(0, STYLE.task.selectedShift * 2, -STYLE.task.selectedShift);
    } else {
      f.material.color.setHex(on ? (f.layerColor ?? STYLE.hover) : f.material.userData.baseColor);
      if (f.fillMaterial) {
        const base = f.fillMaterial.userData.baseOpacity;
        f.fillMaterial.opacity = on ? (f === selected ? STYLE.faceFill.selected : STYLE.faceFill.active) : base * (f.dimmed ? STYLE.dimOpacity : 1);
      }
      f.object.scale.setScalar(on ? 1.04 : 1);
    }
  }

  function select(f, silent = false) {
    const prev = selected;
    selected = f;
    if (prev && prev !== f) paint(prev, prev === hovered);
    if (f) paint(f, true);
    const org = f && f.organism && !f.organism.noSpread ? f.organism : null; // skills layer: only the sphere and its links
    for (const g of figures) {
      g.target.copy(g.base);
      const inFocus = !f || g === f || (org && g.organism === org) || isLinked(f, g);
      g.dimmed = !inFocus;
      g.mats.forEach(m => { m.opacity = inFocus ? m.userData.baseOpacity : m.userData.baseOpacity * STYLE.dimOpacity; });
    }
    if (f) paint(f, true);                        // re-apply: the loop above reset its surface
    if (hovered && hovered !== f) paint(hovered, true);
    if (org) {
      const c = new THREE.Vector3();
      org.figures.forEach(g => c.add(g.base));
      c.multiplyScalar(1 / org.figures.length);
      org.figures.forEach(g => g.target.copy(c).add(g.base.clone().sub(c).multiplyScalar(STYLE.spreadFactor)));
    }
    if (f && f.type === 'person') {
      figures.filter(g => g.isCard && g.data.assignees.includes(f.id)).forEach(pullOut);
    }
    if (f && f.isCard) pullOut(f);
    refreshLinks();
    if (!silent) onSelect(f);
  }

  function isLinked(f, g) {
    return links.some(l => (l.meta.a === f.id && l.meta.b === g.id) || (l.meta.b === f.id && l.meta.a === g.id));
  }

  function refreshLinks() {
    // with a selection, only the selected item's own (direct) links stay strong; all others fade
    const focus = new Set(selected ? [selected.id] : []);
    for (const l of links) {
      const hot = (hovered && (l.meta.a === hovered.id || l.meta.b === hovered.id)) ||
        (selected && (focus.has(l.meta.a) || focus.has(l.meta.b)));
      const o = hot ? STYLE.link.highlightOpacity : selected ? STYLE.link.fadedOpacity : STYLE.link.opacity;
      l.setOpacity(o);
    }
  }

  // hover and click work on any { clientX, clientY } point, so the hand-gesture cursor can reuse them
  function hoverAt(ev) {
    const p = pick(ev);
    setHover(p.figure || null, ev);
    setRingHover(p.ring, ev);
    if (p.ring) renderer.domElement.style.cursor = 'pointer';
  }
  function clickAt(ev, touch = false) {
    const p = pick(ev);
    if (p.ring) {
      onRingClick(p.ring);
      setHover(null, ev);
      setRingHover(p.ring, ev);
      if (p.ring.armed) showRingTag(p.ring, ev);
      return;
    }
    const f = p.figure || null;
    if (touch) { setHover(f, ev); setRingHover(null, ev); } // touch: tap also shows the tag
    select(f && f !== selected ? f : null);
  }

  const el = renderer.domElement;
  el.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') hoverAt(ev); });
  el.addEventListener('pointerdown', ev => { down = { x: ev.clientX, y: ev.clientY }; });
  el.addEventListener('pointerup', ev => {
    if (!down || Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > 6) return; // it was a drag (orbit)
    clickAt(ev, ev.pointerType !== 'mouse');
  });

  // refresh(): re-apply the current hover / selection look after a style change (no camera or panel change)
  return { select, clear: () => select(null), refreshLinks, linksOf, hoverAt, clickAt, getSelected: () => selected, refresh: () => select(selected, true) };
}

function isVisible(o) {
  for (let p = o.parent; p; p = p.parent) if (!p.visible) return false;
  return true;
}
