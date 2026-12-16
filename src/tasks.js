// Task layer (updated 2026-12-13): task cards stand on edge in a ring, like a donut / rolodex.
//  - ring radius grows with the number of tasks (updated 2026-12-15); layout(maxRadius) caps it at
//    half of the layer hexagon's radius. Cards keep STYLE.task.ringGap between their inner edges;
//    the gap between status segments is SEGMENT_GAP x that gap. At the cap, gaps shrink to fit.
//  - each card's right edge points to the ring centre, its left edge points outward
//  - cards are grouped into arc segments by status (To Do, In Progress, Done), with gaps between
//  - progress bar along each card's top edge, growing from the outer edge inward
//  - Blocked = red, inside In Progress; Review = amber mark; Backlog sits in To Do, drawn lighter

import * as THREE from 'three';
import { STYLE, track } from './style.js';
import { Polyline, roundedFacePath } from './figures.js';

export const STACKS = [
  { name: 'To Do', statuses: ['Backlog', 'To Do'] },
  { name: 'In Progress', statuses: ['In Progress', 'Review', 'Blocked'] },
  { name: 'Done', statuses: ['Done'] },
];
const PRIORITY = { High: 0, Medium: 1, Low: 2 };
const SEGMENT_GAP = 5; // gap between status segments = 5 x the gap between cards' inner edges

// Card border = a rounded tube frame like a figure's face, thinner and with tighter corners (2026-12-16)
function frameGeometry(w, h) {
  const face = [[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]];
  const path = roundedFacePath(face, STYLE.frame.insetOrder1, STYLE.task.borderCorner);
  return new THREE.TubeGeometry(new Polyline(path), path.length * 2, STYLE.task.borderWeight, STYLE.frame.tubeRadial, true);
}
const STATUS_COLOR = { 'Backlog': 'todo', 'To Do': 'todo', 'In Progress': 'progress', 'Review': 'review', 'Blocked': 'blocked', 'Done': 'done' };

export function buildTaskLayer(tasks) {
  const T = STYLE.task;
  const group = new THREE.Group();
  const decor = new THREE.Group(); // segment arcs + labels, rebuilt by layout()
  group.add(decor);
  const cards = [];
  const segments = [];

  // card geometry: x = radial length (right edge +x points to centre), y = height.
  // Cards are flat (2026-12-15): a plane with a rounded tube frame like the figures' faces (2026-12-16), no thickness. Surface colour = status.
  const W = T.cardW, H = T.cardD, D = 0;
  const flat = { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 };
  const flatMat = mat => Object.assign(mat, flat);

  for (const stack of STACKS) {
    const list = tasks.filter(t => stack.statuses.includes(t.status))
      .sort((a, b) => stack.statuses.indexOf(b.status) - stack.statuses.indexOf(a.status) || PRIORITY[a.priority] - PRIORITY[b.priority]);
    const seg = { name: stack.name, cards: [] };
    for (const task of list) {
      const card = new THREE.Group();
      const blocked = task.status === 'Blocked';
      const faded = task.status === 'Backlog';
      const box = new THREE.PlaneGeometry(W, H);
      const fill = new THREE.Mesh(box, track(new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide }), 'task.fill', () => (faded ? 0.75 : 1) * STYLE.task.fillOpacity));
      const edges = new THREE.Mesh(frameGeometry(W, H), track(new THREE.MeshBasicMaterial({ transparent: true }), 'line', () => (faded ? STYLE.task.backlogOpacity : 1))); // one border colour for every status (2026-12-16)
      card.add(fill, edges);
      if (task.progress > 0) {
        const len = W * 0.86 * task.progress;
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.05), track(flatMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 1 })), `task.line.${STATUS_COLOR[task.status]}`)); // title bar in the status colour
        bar.position.set(-W * 0.43 + len / 2, H / 2 - 0.12, 0); // starts at the outer (left) edge
        card.add(bar);
      }
      if (task.status === 'Review') {
        const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), track(flatMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 1 })), 'task.review'));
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

  // place everything on a ring; its radius grows with the task count, up to maxRadius
  function layout(maxRadius) {
    const used = segments.filter(s => s.cards.length);
    const n = cards.length;
    const units = (n - used.length) + SEGMENT_GAP * used.length; // gaps around the inner circle, in card-gap units
    let gap = STYLE.task.ringGap;
    let inner = (n * D + units * gap) / (Math.PI * 2);       // inner-edge radius the cards need
    inner = Math.max(inner, STYLE.task.ringMinRadius - W / 2); // default size
    if (inner + W / 2 > maxRadius) {                            // too many tasks: keep max size, tighten gaps
      inner = maxRadius - W / 2;
      gap = Math.max(0, (Math.PI * 2 * inner - n * D) / units);
    } else {
      gap = (Math.PI * 2 * inner - n * D) / units;            // (wider gaps when the default size kicks in)
    }
    const radius = inner + W / 2;
    const card = (D + gap) / inner;                             // angle from one card to the next
    const segGap = (D + SEGMENT_GAP * gap) / inner;             // angle across a segment gap
    let a = segGap / 2;
    decor.clear();
    for (const seg of used) {
      const start = a;
      for (const fig of seg.cards) {
        fig.object.position.set(Math.cos(a) * radius, H / 2, Math.sin(a) * radius);
        fig.object.rotation.set(0, Math.PI - a, 0); // local +x (right edge) -> towards the centre
        fig.base.copy(fig.object.position);
        fig.target.copy(fig.base);
        a += card;
      }
      a -= card;
      const end = a;
      {
        // 1px arcs under the segment (inner + outer edge of the cards), coloured by the cards' status
        // (2026-12-16); one piece per run of neighbouring cards with the same status, and the name outside
        const runs = [];
        seg.cards.forEach((c, k) => {
          const key = STATUS_COLOR[c.data.status];
          const t = start + k * card;
          if (runs.length && runs[runs.length - 1].key === key) runs[runs.length - 1].to = t;
          else runs.push({ key, from: t, to: t });
        });
        runs.forEach((run, k) => {
          const t0 = run.from - card * (k === 0 ? 0.45 : 0.5), t1 = run.to + card * (k === runs.length - 1 ? 0.45 : 0.5);
          for (const r of [radius - W / 2 - 0.08, radius + W / 2 + 0.08]) {
            const pts = [];
            for (let i = 0; i <= 24; i++) {
              const t = t0 + (t1 - t0) * i / 24;
              pts.push(new THREE.Vector3(Math.cos(t) * r, 0, Math.sin(t) * r));
            }
            decor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), track(new THREE.LineBasicMaterial(), `task.line.${run.key}`)));
          }
        });
        const mid = (start + end) / 2;
        const label = makeLabel(`${seg.name} · ${seg.cards.length}`);
        label.position.set(Math.cos(mid) * (radius + W / 2 + 0.75), 0.15, Math.sin(mid) * (radius + W / 2 + 0.75));
        decor.add(label);
      }
      a += segGap;
    }
    return radius;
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
  ctx.font = font; ctx.fillStyle = '#' + STYLE.label.toString(16).padStart(6, '0'); ctx.textBaseline = 'middle';
  ctx.fillText(text, 8, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(size * c.width / c.height, size, 1);
  return s;
}
