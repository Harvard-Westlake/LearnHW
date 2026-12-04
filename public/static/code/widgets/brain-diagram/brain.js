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

scene.add(new THREE.HemisphereLight(0xffffff, 0x77666a, 1.35));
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
let zoom = 1;

function render() { renderer.render(scene, camera); }
function resize() {
  const width = host.clientWidth;
  const height = host.clientHeight;
  if (!width || !height) return;
  camera.aspect = width / height;
  // Fit the entire model at every rotation, including narrow phone displays.
  const vertical = THREE.MathUtils.degToRad(camera.fov / 2);
  const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
  camera.position.set(0, 0, modelRadius / Math.sin(Math.min(vertical, horizontal)) * 1.04 / zoom);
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
const selector = document.querySelector('#hemisphere');
const title = document.querySelector('#hemisphere-title');
const description = document.querySelector('#hemisphere-description');
const detailPanel = document.querySelector('.brain-details');
// Hemisphere functions from Chapter 2 pp. 88–96; region text approved by the user.
const details = {
  brainstem: { title: 'Brainstem', description: 'Regulates automatic survival functions, including breathing and heartbeat, and helps control sleep and arousal.' },
  hindbrain: { title: 'Hindbrain', description: 'Supports breathing, sleep, and arousal, and helps coordinate movement and balance.' },
  midbrain: { title: 'Midbrain', description: 'Helps control movement and relays information involved in seeing and hearing.' },
  medulla: { title: 'Medulla', description: 'Controls heartbeat and breathing.' },
  pons: { title: 'Pons', description: 'Helps coordinate movement and controls sleep.' },
  thalamus: { title: 'Thalamus', description: 'Directs incoming sensory information to the appropriate areas of the cerebral cortex.' },
  amygdala: { title: 'Amygdala', description: 'Involved in fear, aggression, rage, and other strong emotions.' },
  hypothalamus: { title: 'Hypothalamus', description: 'Regulates hunger, thirst, body temperature, sexual behavior, emotion, reward, and the endocrine system.' },
  hippocampus: { title: 'Hippocampus', description: 'Helps process conscious memories of facts and events.' },
  reticular: { title: 'Reticular formation', description: 'Helps control arousal and filters incoming information.' },
  cerebellum: { title: 'Cerebellum', description: 'Coordinates balance, movement, sensory input, and nonverbal learning.' },
  forebrain: { title: 'Forebrain', description: 'Supports complex thinking, sensory processing, and voluntary movement, along with memory, emotions, and motivation.' },
  left: {
    title: 'Left hemisphere',
    description: 'Supports reading, writing, speaking, understanding language, and arithmetic reasoning.',
  },
  right: {
    title: 'Right hemisphere',
    description: 'Helps make inferences and understand implied meaning in speech.',
  },
};
const regionParts = {
  midbrain: ['FJ1738', 'FJ1762', 'FJ1770', 'FJ1779', 'FJ1810', 'FJ1817', 'FJ1826'],
  pons: ['FJ1775', 'FJ1822'],
  medulla: ['FJ1769', 'FJ1831'],
  cerebellum: ['FJ1781', 'FJ1830'],
  thalamus: ['FJ1782'],
};
const memberships = {
  midbrain: ['brainstem', 'hindbrain', 'midbrain'],
  pons: ['brainstem', 'hindbrain', 'pons'],
  medulla: ['brainstem', 'hindbrain', 'medulla'],
  cerebellum: ['hindbrain', 'cerebellum'],
  thalamus: ['thalamus'],
};
const adjacentSections = {
  left: ['right', 'forebrain'], right: ['left', 'forebrain'], forebrain: ['left', 'right', 'thalamus'],
  brainstem: ['midbrain', 'pons', 'medulla', 'hindbrain'], hindbrain: ['brainstem', 'pons', 'medulla', 'cerebellum'],
  midbrain: ['brainstem', 'pons', 'thalamus'], pons: ['midbrain', 'medulla', 'cerebellum'],
  medulla: ['pons'], cerebellum: ['pons', 'hindbrain'], thalamus: ['midbrain', 'forebrain', 'hypothalamus'], reticular: ['midbrain'],
  hypothalamus: ['thalamus', 'amygdala'], amygdala: ['hippocampus', 'hypothalamus'], hippocampus: ['amygdala'],
};
let model;
const selectableMeshes = [];
function showSection() {
  if (!model) return;
  const selection = selector.value;
  detailPanel.hidden = selection === 'whole';
  if (selection !== 'whole') {
    title.textContent = details[selection].title;
    description.textContent = details[selection].description;
  }
  model.position.set(0, 0, 0);
  brain.quaternion.identity();
  brain.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  const neighbors = adjacentSections[selection] || [];
  model.traverse(object => {
    if (!object.isMesh) return;
    const tags = object.userData.sections || ['whole'];
    const selected = tags.includes(selection);
    const adjacent = !selected && tags.some(tag => neighbors.includes(tag));
    // The supplemental atlas meshes use their own source coordinates. Keep them
    // out of the whole-brain composition; only the centered MRI-derived model
    // belongs in that view. For a selected structure, retain the requested
    // translucent context and opaque touching structures.
    object.visible = selection === 'whole' ? selected : true;
    object.material.transparent = selection !== 'whole' && !selected;
    object.material.opacity = selected || selection === 'whole' ? 1 : adjacent ? 0.4 : 0.13;
    object.material.depthWrite = !object.material.transparent;
    object.material.color.set(selection === 'whole' ? '#dba4aa' : selected ? '#4f91c7' : adjacent ? '#e6a575' : '#dba4aa');
    if (object.visible && (selected || adjacent)) bounds.expandByObject(object);
  });
  // The source brain mesh is not centered at the origin. Center the visible
  // composition before fitting the camera, including the whole brain view.
  model.position.copy(bounds.isEmpty() ? new THREE.Vector3() : bounds.getCenter(new THREE.Vector3()).negate());
  model.updateMatrixWorld(true);
  modelRadius = 0;
  const vertex = new THREE.Vector3();
  model.traverse(object => {
    if (!object.isMesh || !object.visible) return;
    const positions = object.geometry.attributes.position;
    for (let i = 0; i < positions.count; i += 1) {
      vertex.fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld);
      modelRadius = Math.max(modelRadius, vertex.length());
    }
  });
  brain.rotation.y = selection === 'left' ? -Math.PI / 2 : selection === 'right' ? Math.PI / 2 : -0.55;
  host.setAttribute('aria-label', `${selector.selectedOptions[0].textContent}. Drag to rotate.`);
  resize();
}
selector.addEventListener('change', showSection);
try {
  const loader = new GLTFLoader();
  const loaded = await loader.loadAsync(new URL('./brain.glb?v=smoothed-5', import.meta.url).href);
  model = loaded.scene;
  model.traverse(object => {
    if (!object.isMesh) return;
    const cortex = object.name === 'left' || object.name === 'right';
    object.userData.sections = cortex ? ['whole', object.name, 'forebrain'] : ['whole'];
    object.userData.selection = cortex ? object.name : object.name === 'brain-stem' ? 'brainstem' : 'hindbrain';
  });
  // These separately sourced atlas parts share one coordinate frame with each other.
  // They are used for isolated region views, without claiming registration to the MRI surface.
  const parts = Object.entries(regionParts).flatMap(([part, codes]) => codes.map(code => ({part, code})));
  const assets = await Promise.all(parts.map(async ({part, code}) => {
    const asset = await loader.loadAsync(new URL(`./regions/${code}.glb`, import.meta.url).href);
    const meshes = [];
    if (!asset.scene) return meshes;
    asset.scene.updateMatrixWorld(true);
    asset.scene.traverse(object => {
      if (!object.isMesh) return;
      const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld);
      geometry.rotateX(-Math.PI / 2).scale(0.02, 0.02, 0.02);
      const mesh = new THREE.Mesh(geometry, object.material);
      mesh.name = code;
      mesh.userData.sections = memberships[part] || ['reticular'];
      mesh.userData.selection = part;
      meshes.push(mesh);
    });
    return meshes;
  }));
  const atlasMeshes = assets.flat();
  const atlasCerebellum = new THREE.Box3();
  atlasMeshes.filter(mesh => mesh.userData.selection === 'cerebellum')
    .forEach(mesh => atlasCerebellum.expandByObject(mesh));
  const surfaceCerebellum = model.getObjectByName('cerebellum');
  if (surfaceCerebellum && !atlasCerebellum.isEmpty()) {
    const offset = new THREE.Box3().setFromObject(surfaceCerebellum)
      .getCenter(new THREE.Vector3())
      .sub(atlasCerebellum.getCenter(new THREE.Vector3()));
    atlasMeshes.forEach(mesh => mesh.geometry.translate(offset.x, offset.y, offset.z));
  }
  atlasMeshes.forEach(mesh => model.add(mesh));
  const limbic = await loader.loadAsync(new URL('./regions/limbic.glb', import.meta.url).href);
  limbic.scene.traverse(object => {
    if (!object.isMesh) return;
    object.userData.sections = [object.name];
    object.userData.selection = object.name;
  });
  model.add(limbic.scene);
  // Place the small hypothalamus beneath and slightly anterior to the thalamus.
  const thalamusBounds = new THREE.Box3();
  atlasMeshes.filter(mesh => mesh.userData.selection === 'thalamus')
    .forEach(mesh => thalamusBounds.expandByObject(mesh));
  if (!thalamusBounds.isEmpty()) {
    const center = thalamusBounds.getCenter(new THREE.Vector3());
    const hypothalamus = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24));
    hypothalamus.name = 'hypothalamus';
    hypothalamus.scale.set(0.21, 0.13, 0.2);
    hypothalamus.position.set(0, center.y - 0.32, center.z + 0.12);
    hypothalamus.userData.sections = ['hypothalamus'];
    hypothalamus.userData.selection = 'hypothalamus';
    model.add(hypothalamus);
  }
  // The atlas has no standalone reticular formation mesh; use its midbrain core as an approximate functional region.
  // Approximate the diffuse reticular core using the available midbrain mesh group.
  model.children.filter(object => object.isMesh && object.userData.sections.includes('midbrain'))
    .forEach((part, index) => {
      const reticular = part.clone();
      reticular.name = `reticular-${index}`;
      reticular.userData.sections = ['reticular'];
      reticular.userData.selection = 'reticular';
      model.add(reticular);
    });
  model.traverse(object => {
    if (!object.isMesh) return;
    selectableMeshes.push(object);
    const oldMaterial = object.material;
    object.material = new THREE.MeshStandardMaterial({
      color: '#dba4aa', roughness: 0.9, metalness: 0,
      side: THREE.DoubleSide,
    });
    if (Array.isArray(oldMaterial)) oldMaterial.forEach(material => material.dispose());
    else oldMaterial.dispose();
  });
  brain.add(model);
  selector.disabled = false;
  status.remove();
  showSection();
} catch (error) {
  status.textContent = 'The brain could not load. ' + (error instanceof Error ? error.message : String(error));
  console.error('Brain model loading failed:', error);
}

// Rotate about screen axes so dragging remains predictable from any viewpoint.
let pointerId = null;
let previousX = 0;
let previousY = 0;
let startX = 0;
let startY = 0;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const turn = new THREE.Quaternion();
function setZoom(value) {
  zoom = THREE.MathUtils.clamp(value, 0.65, 2.8);
  resize();
}
document.querySelector('#zoom-in').addEventListener('click', () => setZoom(zoom * 1.2));
document.querySelector('#zoom-out').addEventListener('click', () => setZoom(zoom / 1.2));
host.addEventListener('wheel', event => {
  event.preventDefault();
  setZoom(zoom * Math.exp(-event.deltaY * 0.001));
}, { passive: false });
function rotate(dx, dy) {
  turn.setFromEuler(new THREE.Euler(dy * 0.007, dx * 0.007, 0, 'YXZ'));
  brain.quaternion.premultiply(turn).normalize();
  render();
}
host.addEventListener('pointerdown', event => {
  if (pointerId !== null || event.button !== 0 || event.target.closest('.zoom-controls')) return;
  pointerId = event.pointerId;
  previousX = event.clientX;
  previousY = event.clientY;
  startX = event.clientX;
  startY = event.clientY;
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
  if (event.type === 'pointerup' && model &&
      Math.hypot(event.clientX - startX, event.clientY - startY) < 5) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1,
      -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(selectableMeshes.filter(mesh => mesh.visible), false)[0];
    if (hit && selector.value === 'whole') {
      selector.value = hit.object.userData.selection;
      showSection();
    }
  }
  pointerId = null;
  host.style.cursor = 'grab';
}
host.addEventListener('pointerup', release);
host.addEventListener('pointercancel', release);
host.addEventListener('lostpointercapture', release);
