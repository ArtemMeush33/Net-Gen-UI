// Flying buttresses: third-party services. They stand outside the round end.
// Each one leans on the chapel of the part that uses it, so the form itself shows the connection.
import * as THREE from 'three';
import { CONFIG } from './config.js';

const S = CONFIG.supports, E = CONFIG.end;

export function layoutSupports(services, parts, plan) {
  return services.map(data => {
    const index = parts.findIndex(p => p.id === data.supports), { dir, foot } = plan.places[index];
    const same = services.filter(s => s.supports === data.supports), shift = (same.indexOf(data) - (same.length - 1) / 2) * 1.2; // several services for one part stand side by side
    const item = { id: data.id, kind: 'service', data, part: data.supports, dir };
    item.at = foot(E.ambulatory).setY(E.chapelTop);
    item.foot = foot(E.ambulatory + E.chapel + S.distance).addScaledVector(new THREE.Vector3(-dir.z, 0, dir.x), shift);
    item.segments = lines(item);
    return item;
  });
}

function lines({ foot, at, dir }) {
  const out = [], add = (a, b) => out.push(a, b), h = S.width / 2, height = S.height;
  const corner = (y, i) => new THREE.Vector3(foot.x + (i === 0 || i === 3 ? -h : h), y, foot.z + (i < 2 ? -h : h));
  const tip = new THREE.Vector3(foot.x, height + S.pinnacle, foot.z);
  for (let i = 0; i < 4; i++) {
    add(corner(0, i), corner(height, i));
    add(corner(height, i), tip);
    for (const y of [height, height * 0.5]) add(corner(y, i), corner(y, (i + 1) % 4));
  }
  // Flyer: straight top edge, curved lower edge, small struts between them
  const start = foot.clone().addScaledVector(dir, -h).setY(height);
  const n = 20, top = [], under = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    top.push(start.clone().lerp(at, t));
    under.push(start.clone().lerp(at, t).setY(height - 1.5 + (at.y - 0.12 - height + 1.5) * Math.sin(t * Math.PI / 2)));
  }
  for (let i = 0; i < n; i++) { add(top[i], top[i + 1]); add(under[i], under[i + 1]); }
  for (const i of [3, 6, 9]) add(top[i], under[i]);
  return out;
}
