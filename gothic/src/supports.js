// Flying buttresses: third-party services. They stand outside the building and support it.
// One group, so all stand in one row on one side. The order follows the parts of the rose, clockwise.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const S = CONFIG.supports;

export function layoutSupports(services, partCells, rows) {
  const order = id => partCells.findIndex(c => c.id === id);
  const items = services.map(data => ({ id: data.id, kind: 'service', data, part: data.supports, side: S.side }))
    .sort((a, b) => order(a.part) - order(b.part));
  items.forEach((item, i) => {
    const z = items.length <= rows.length ? rows[Math.floor((rows.length - items.length) / 2) + i]
      : THREE.MathUtils.lerp(rows[0], rows.at(-1), i / (items.length - 1));
    item.at = new THREE.Vector3(S.side * CONFIG.nave.half, S.joint, z);
    item.foot = new THREE.Vector3(S.side * (CONFIG.nave.half + S.distance), 0, z);
    item.segments = lines(item);
  });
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
