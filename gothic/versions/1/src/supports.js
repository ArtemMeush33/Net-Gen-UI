// Flying buttresses: third-party services. Each one stands outside the building
// and carries the part of the project that depends on it.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const S = CONFIG.supports;

export function layoutSupports(services, partCells) {
  const items = services.map(data => {
    const angle = partCells.find(c => c.id === data.supports).angle;
    const r = CONFIG.rose.rim[1];
    const at = new THREE.Vector3(Math.cos(angle) * r, CONFIG.rose.centerY + Math.sin(angle) * r, 0);
    return { id: data.id, kind: 'service', data, part: data.supports, at, side: at.x < 0 ? -1 : 1 };
  });
  // On each side: the lower the point, the closer the pier. This keeps the arches from crossing.
  for (const side of [-1, 1]) {
    const own = items.filter(i => i.side === side).sort((a, b) => a.at.y - b.at.y);
    own.forEach((item, i) => {
      item.foot = new THREE.Vector3(side * (S.firstX + S.stepX * i), 0, S.stepZ * ((own.length - 1) / 2 - i));
      item.height = item.at.y - S.drop;
      item.segments = lines(item);
    });
  }
  return items;
}

function lines({ foot, height, at, side }) {
  const out = [], add = (a, b) => out.push(a, b), h = S.width / 2;
  const corner = (y, i) => new THREE.Vector3(foot.x + (i === 0 || i === 3 ? -h : h), y, foot.z + (i < 2 ? -h : h));
  const tip = new THREE.Vector3(foot.x, height + S.pinnacle, foot.z);
  for (let i = 0; i < 4; i++) {
    add(corner(0, i), corner(height, i));
    add(corner(height, i), tip);
    for (const y of [height, height * 0.5]) add(corner(y, i), corner(y, (i + 1) % 4));
  }
  // Flyer: straight top edge, curved lower edge, small struts between them
  const start = new THREE.Vector3(foot.x - side * h, height, foot.z);
  const low = new THREE.Vector3(start.x, height - 1.5, foot.z);
  const n = 20, top = [], under = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = t * Math.PI / 2;
    top.push(start.clone().lerp(at, t));
    under.push(new THREE.Vector3(low.x + (at.x - low.x) * t, low.y + (at.y - 0.12 - low.y) * Math.sin(a), low.z + (at.z - low.z) * t));
  }
  for (let i = 0; i < n; i++) { add(top[i], top[i + 1]); add(under[i], under[i + 1]); }
  for (const i of [3, 6, 9]) add(top[i], under[i]);
  return out;
}
