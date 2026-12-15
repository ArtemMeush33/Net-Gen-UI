// Task layer (updated 2026-12-13): task cards stand on edge in a ring, like a donut / rolodex.
//  - ring radius = half of the layer hexagon's radius (set by layout(radius))
//  - each card's right edge points to the ring centre, its left edge points outward
//  - cards are grouped into arc segments by status (To Do, In Progress, Done), with gaps between
//  - progress bar along each card's top edge, growing from the outer edge inward
//  - Blocked = red, inside In Progress; Review = amber mark; Backlog sits in To Do, drawn lighter

import * as THREE from 'three';
import { STYLE, track } from './style.js';

export const STACKS = [
  { name: 'To Do', statuses: ['Backlog', 'To Do'] },
  { name: 'In Progress', statuses: ['In Progress', 'Review', 'Blocked'] },
  { name: 'Done', statuses: ['Done'] },
];
const PRIORITY = { High: 0, Medium: 1, Low: 2 };
const SEGMENT_GAP = 2; // empty card slots between status segments

export function buildTaskLayer(tasks) {
  const T = STYLE.task;
  const group = new THREE.Group();
  const decor = new THREE.Group(); // segment arcs + labels, rebuilt by layout()
  group.add(decor);
  const cards = [];
  const segments = [];

  // card geometry: x = radial length (right edge +x points to centre), y = height, z = thickness
  const W = T.cardW, H = T.cardD, D = T.cardH;

  for (const stack of STACKS) {
    const list = tasks.filter(t => stack.statuses.includes(t.status))
      .sort((a, b) => stack.statuses.indexOf(b.status) - stack.statuses.indexOf(a.status) || PRIORITY[a.priority] - PRIORITY[b.priority]);
    const seg = { name: stack.name, cards: [] };
    for (const task of list) {
      const card = new THREE.Group();
      const blocked = task.status === 'Blocked';
      const faded = task.status === 'Backlog';
      const box = new THREE.BoxGeometry(W, H, D);
      const fill = new THREE.Mesh(box, track(new THREE.MeshBasicMaterial({ transparent: true }), 'task.fill', () => (faded ? 0.75 : 1) * STYLE.task.fillOpacity));
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), track(new THREE.LineBasicMaterial({ transparent: true }), () => (blocked ? STYLE.link.blocked : STYLE.line), () => (faded ? STYLE.task.backlogOpacity : 1)));
      card.add(fill, edges);
      if (task.progress > 0) {
        const len = W * 0.86 * task.progress;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, D * 1.4), track(new THREE.MeshBasicMaterial({ transparent: true, opacity: 1 }), () => (blocked ? STYLE.link.blocked : STYLE.task.progress)));
        bar.position.set(-W * 0.43 + len / 2, H / 2 - 0.12, 0); // starts at the outer (left) edge
        card.add(bar);
      }
      if (task.status === 'Review') {
        const mark = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, D * 1.4), track(new THREE.MeshBasicMaterial({ transparent: true, opacity: 1 }), 'task.review'));
        mark.position.set(W / 2 - 0.15, -H / 2 + 0.15, 0);
        card.add(mark);
      }
      const fig = { id: task.id, type: 'task', order: 0, data: task, object: card, isCard: true };
      fig.base = new THREE.Vector3();
      fig.target = new THREE.Vector3();
      fill.userData.figure = fig;
      fig.hit = fill;
      fig.materials = card.children.map(c => c.material);
      cards.push(fig);
      seg.cards.push(fig);
      group.add(card);
    }
    segments.push(seg);
  }

  // place everything on a ring of the given radius (cards' centres sit on the ring)
  function layout(radius) {
    const slots = cards.length + SEGMENT_GAP * segments.length;
    const step = (Math.PI * 2) / slots;
    let i = SEGMENT_GAP / 2;
    decor.clear();
    for (const seg of segments) {
      const start = i;
      for (const fig of seg.cards) {
        const a = i * step;
        fig.object.position.set(Math.cos(a) * radius, H / 2, Math.sin(a) * radius);
        fig.object.rotation.set(0, Math.PI - a, 0); // local +x (right edge) -> towards the centre
        fig.base.copy(fig.object.position);
        fig.target.copy(fig.base);
        i++;
      }
      const end = i - 1;
      if (seg.cards.length) {
        // thin arcs under the segment (inner + outer edge of the cards) and its name outside
        for (const r of [radius - W / 2 - 0.08, radius + W / 2 + 0.08]) {
          const pts = [];
          for (let k = 0; k <= 24; k++) {
            const a = (start - 0.45 + (end - start + 0.9) * k / 24) * step;
            pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
          }
          decor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), track(new THREE.LineBasicMaterial(), 'space.boundsColor')));
        }
        const mid = ((start + end) / 2) * step;
        const label = makeLabel(`${seg.name} · ${seg.cards.length}`);
        label.position.set(Math.cos(mid) * (radius + W / 2 + 0.75), 0.15, Math.sin(mid) * (radius + W / 2 + 0.75));
        decor.add(label);
      }
      i += SEGMENT_GAP;
    }
  }
  layout(4);

  return { group, cards, layout, height: H };
}

// Small flat text label (canvas texture), used for segment names.
export function makeLabel(text, size = 0.26) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const font = '500 56px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
  ctx.font = font;
  c.width = Math.ceil(ctx.measureText(text).width) + 16; c.height = 84;
  ctx.font = font; ctx.fillStyle = '#555'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 8, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(size * c.width / c.height, size, 1);
  return s;
}
