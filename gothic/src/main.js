// Gothic structure: starting scene with placeholders only.
// Self-contained: never import from the main interface or from prototypes.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CONFIG } from './config.js';

const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
stage.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.background);
const camera = new THREE.PerspectiveCamera(CONFIG.camera.fov, 1, 0.1, 200);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(...CONFIG.camera.target);
controls.minDistance = CONFIG.camera.minDistance;
controls.maxDistance = CONFIG.camera.maxDistance;
controls.enableDamping = true;

const ink = new THREE.LineBasicMaterial({ color: CONFIG.line });
const faint = new THREE.LineBasicMaterial({ color: CONFIG.faint });

// Foundation: its top face is at y = 0
const f = CONFIG.foundation;
const foundation = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(f.width, f.height, f.depth)), ink);
foundation.position.y = -f.height / 2;
scene.add(foundation);

// Rose window: outline only, the pattern is not designed yet
const r = CONFIG.rose;
const circle = new THREE.EllipseCurve(0, 0, r.radius, r.radius).getPoints(r.segments);
const rose = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(circle.slice(0, -1)), ink);
rose.position.y = r.centerY;
scene.add(rose);

// Vertical axis: the structure grows up and down from the rose
const axis = (from, to) => scene.add(new THREE.Line(
  new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, from, 0), new THREE.Vector3(0, to, 0)]), faint));
axis(0, r.centerY - r.radius);
axis(r.centerY + r.radius, CONFIG.axisTop);

// Labels follow points in the scene
const labels = [
  ['Rose window', new THREE.Vector3(r.radius, r.centerY, 0)],
  ['Foundation', new THREE.Vector3(f.width / 2, -f.height, f.depth / 2)],
].map(([text, point]) => {
  const el = document.createElement('div');
  el.className = 'label';
  el.textContent = text;
  document.body.append(el);
  return { el, point };
});

const p = new THREE.Vector3();
function placeLabels() {
  for (const { el, point } of labels) {
    p.copy(point).project(camera);
    const x = Math.min((p.x + 1) / 2 * innerWidth + 8, innerWidth - el.offsetWidth - 8);
    el.style.transform = `translate(${Math.max(8, x)}px, ${(1 - p.y) / 2 * innerHeight + 8}px)`;
  }
}

function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
// Start further away on narrow screens so the whole structure fits
const target = new THREE.Vector3(...CONFIG.camera.target);
camera.position.set(...CONFIG.camera.position).sub(target)
  .multiplyScalar(Math.max(1, 0.9 * innerHeight / innerWidth)).add(target);
addEventListener('resize', resize);
resize();

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
  placeLabels();
});
