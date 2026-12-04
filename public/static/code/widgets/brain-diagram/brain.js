import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

const host = document.querySelector('#brain-view');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#faf9f8');
const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
host.appendChild(renderer.domElement);
host.style.cursor = 'grab';
renderer.domElement.setAttribute('aria-label', 'Three-dimensional brain. Drag to rotate.');

scene.add(new THREE.HemisphereLight(0xffffff, 0x77666a, 2.1));
const key = new THREE.DirectionalLight(0xfff5ed, 2.5);
key.position.set(-3, 5, 6);
scene.add(key);
const fill = new THREE.DirectionalLight(0xe8efff, 0.9);
fill.position.set(4, 0, 3);
scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, 1.4);
rim.position.set(2, 3, -4);
scene.add(rim);
const brain = new THREE.Group();
scene.add(brain);
let modelRadius = 1;

function render() { renderer.render(scene, camera); }
function resize() {
  const width = host.clientWidth;
  const height = host.clientHeight;
  if (!width || !height) return;
  camera.aspect = width / height;
  // Fit the entire model at every rotation, including narrow phone displays.
  const vertical = THREE.MathUtils.degToRad(camera.fov / 2);
  const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
  camera.position.set(0, 0, modelRadius / Math.sin(Math.min(vertical, horizontal)) * 1.04);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  render();
}
new ResizeObserver(resize).observe(host);
resize();

const status = document.createElement('p');
status.textContent = 'Loading brain…';
status.setAttribute('role', 'status');
Object.assign(status.style, { position: 'absolute', left: '1rem', top: '0', color: '#59636c' });
host.appendChild(status);
try {
  const { scene: model } = await new GLTFLoader().loadAsync(new URL('./brain.glb', import.meta.url).href);
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  model.position.sub(center);
  model.traverse(object => {
    if (object.isMesh) {
      object.material.metalness = 0;
      object.material.roughness = 0.85;
      object.material.color.set('#edc5c8');
    }
  });
  brain.add(model);
  model.updateMatrixWorld(true);
  modelRadius = 0;
  const vertex = new THREE.Vector3();
  model.traverse(object => {
    if (!object.isMesh) return;
    const positions = object.geometry.attributes.position;
    for (let i = 0; i < positions.count; i += 1) {
      vertex.fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld);
      modelRadius = Math.max(modelRadius, vertex.length());
    }
  });
  brain.rotation.y = -0.55;
  status.remove();
  resize();
} catch (error) {
  status.textContent = 'The brain could not load. Refresh the page to try again.';
  console.error('Brain model loading failed:', error);
}

// Rotate about screen axes so dragging remains predictable from any viewpoint.
let pointerId = null;
let previousX = 0;
let previousY = 0;
const turn = new THREE.Quaternion();
function rotate(dx, dy) {
  turn.setFromEuler(new THREE.Euler(dy * 0.007, dx * 0.007, 0, 'YXZ'));
  brain.quaternion.premultiply(turn).normalize();
  render();
}
host.addEventListener('pointerdown', event => {
  if (pointerId !== null || event.button !== 0) return;
  pointerId = event.pointerId;
  previousX = event.clientX;
  previousY = event.clientY;
  host.setPointerCapture(pointerId);
  host.style.cursor = 'grabbing';
});
host.addEventListener('pointermove', event => {
  if (event.pointerId !== pointerId) return;
  rotate(event.clientX - previousX, event.clientY - previousY);
  previousX = event.clientX;
  previousY = event.clientY;
});
function release(event) {
  if (event.pointerId !== pointerId) return;
  pointerId = null;
  host.style.cursor = 'grab';
}
host.addEventListener('pointerup', release);
host.addEventListener('pointercancel', release);
host.addEventListener('lostpointercapture', release);
