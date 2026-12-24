// Flying buttresses: third-party services. They stand outside the building and support it.
// Side and order follow the part of the rose that depends on the service.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const S = CONFIG.supports;

export function layoutSupports(services, partCells, rows) {
  const items = services.map(data => {
    const part = partCells.find(c => c.id === data.supports);
    return { id: data.id, kind: 'service', data, part: part.id, color: part.color, angle: part.angle, side: Math.cos(part.angle) < 0 ? -1 : 1 };
  });
  for (const side of [-1, 1]) {
    const own = items.filter(i => i.side === side).sort((a, b) => Math.sin(b.angle) - Math.sin(a.angle));
    own.forEach((item, i) => {
      const z = own.length <= rows.length ? rows[Math.floor((rows.length - own.length) / 2) + i]
        : THREE.MathUtils.lerp(rows[0], rows.at(-1), i / (own.length - 1));
      item.at = new THREE.Vector3(side * CONFIG.nave.half, S.joint, z);
      item.foot = new THREE.Vector3(side * (CONFIG.nave.half + S.distance), 0, z);
      item.segments = lines(item);
    });
  }
  return items;
}

function lines({ foot, at, side }) {
  const out = [], add = (a, b) => out.push(a, b), h = S.width / 2, height = S.height;
  const corner = (y, i) => new THREE.Vector3(foot.x + (i === 0 || i === 3 ? -h : h), y, foot.z + (i < 2 ? -h : h));
  const tip = new THREE.Vector3(foot.x, height + S.pinnacle, foot.z);
  for (let i = 0; i < 4; i++) {
    add(corner(0, i), corner(height, i));
    add(corner(height, i), tip);
    for (const y of [height, height * 0.5]) add(corner(y, i), corner(y, (i + 1) % 4));
  }
  // Flyer: straight top edge, curved lower edge, small struts between them
  const start = new THREE.Vector3(foot.x - side * h, height, foot.z);
  const n = 20, top = [], under = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    top.push(start.clone().lerp(at, t));
    under.push(new THREE.Vector3(start.x + (at.x - start.x) * t, height - 1.5 + (at.y - 0.12 - height + 1.5) * Math.sin(t * Math.PI / 2), foot.z));
  }
  for (let i = 0; i < n; i++) { add(top[i], top[i + 1]); add(under[i], under[i + 1]); }
  for (const i of [3, 6, 9]) add(top[i], under[i]);
  return out;
}
