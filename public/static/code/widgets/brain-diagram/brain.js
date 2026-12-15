import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { neurotransmitterDescriptions, sources } from './neurotransmitter-descriptions.js';
import { drugDescriptions, drugSources } from './drug-descriptions.js';
import { cortexDescriptions } from './cortex-descriptions.js';
import { cortexEffects, cortexEffectSources } from './cortex-effects.js';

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
const brainRegionCurrent = document.querySelector('#brain-region-current');
const brainRegionChoices = document.querySelectorAll('[data-brain-region]');
const brainGroupingNote = document.querySelector('#brain-grouping-note');
const title = document.querySelector('#hemisphere-title');
const description = document.querySelector('#hemisphere-description');
const cortexDescription = document.querySelector('#cortex-description');
const detailPanel = document.querySelector('.brain-details');
const brainControls = document.querySelector('.brain-controls');
const brainExtraControls = document.querySelector('.brain-extra-controls');
const effectsMenu = document.querySelector('#effects-menu');
const neurotransmitterMenu = document.querySelector('#neurotransmitter-menu');
const drugMenu = document.querySelector('#drug-menu');
const neurotransmitterButtons = document.querySelectorAll('[data-neurotransmitter]');
const drugButtons = document.querySelectorAll('[data-drug]');
let selectedNeurotransmitter = '';
let selectedDrug = '';
const neurotransmitterDetails = document.querySelector('#neurotransmitter-details');
const oxytocinContent = document.querySelector('#oxytocin-content');
const additionalContent = document.querySelector('#additional-neurotransmitter-content');
const oxytocinOverview = oxytocinContent.querySelector('[data-brain-structure="whole"]');
const oxytocinRegions = oxytocinContent.querySelectorAll('h3[data-brain-structure]');
oxytocinContent.querySelectorAll('a[href]').forEach(link => {
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
});
function updateNeurotransmitterDetails() {
  const category = neurotransmitterMenu.open ? 'neurotransmitter' : drugMenu.open ? 'drug' : '';
  const effect = category === 'neurotransmitter' ? selectedNeurotransmitter : selectedDrug;
  if (!effectsMenu.open || !category || !effect) {
    neurotransmitterDetails.hidden = true;
    return;
  }
  const selectedStructure = selector.value;
  const cortexEntry = cortexEffects[effect]?.[selectedStructure];
  if (cortexEntry) {
    oxytocinContent.hidden = true;
    additionalContent.hidden = false;
    const heading = document.createElement('h2');
    heading.textContent = (category === 'drug' ? drugDescriptions[effect] : neurotransmitterDescriptions[effect])?.title || 'Oxytocin';
    const regionHeading = document.createElement('h3');
    regionHeading.textContent = selector.selectedOptions[0].textContent;
    const paragraph = document.createElement('p');
    paragraph.textContent = cortexEntry.text;
    const sourceDetails = document.createElement('details');
    sourceDetails.className = 'sources';
    const sourceSummary = document.createElement('summary');
    sourceSummary.textContent = 'Sources';
    const sourceList = document.createElement('ol');
    cortexEntry.sourceKeys.forEach(key => {
      const [label, url] = cortexEffectSources[key];
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = url;
      link.textContent = label;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.append(link);
      sourceList.append(item);
    });
    sourceDetails.append(sourceSummary, sourceList);
    additionalContent.replaceChildren(heading, regionHeading, paragraph, sourceDetails);
    neurotransmitterDetails.hidden = false;
    return;
  }
  if (effect === 'oxytocin') {
    if (selectedStructure !== 'whole' && ![...oxytocinRegions].some(heading => heading.dataset.brainStructure === selectedStructure)) {
      neurotransmitterDetails.hidden = true;
      return;
    }
    oxytocinContent.hidden = false;
    additionalContent.hidden = true;
    oxytocinOverview.hidden = selectedStructure !== 'whole';
    oxytocinRegions.forEach(heading => {
      const visible = heading.dataset.brainStructure === selectedStructure;
      heading.hidden = !visible;
      heading.nextElementSibling.hidden = !visible;
    });
  } else {
    const description = category === 'drug' ? drugDescriptions[effect] : neurotransmitterDescriptions[effect];
    const effectSources = category === 'drug' ? drugSources : sources;
    const entry = description?.regions[selectedStructure];
    if (!entry) {
      neurotransmitterDetails.hidden = true;
      return;
    }
    oxytocinContent.hidden = true;
    additionalContent.hidden = false;
    const heading = document.createElement('h2');
    heading.textContent = description.title;
    const content = [heading];
    if (selectedStructure !== 'whole') {
      const regionHeading = document.createElement('h3');
      regionHeading.textContent = selector.selectedOptions[0].textContent;
      content.push(regionHeading);
    }
    const paragraph = document.createElement('p');
    paragraph.textContent = entry.text;
    content.push(paragraph);

    const sourceDetails = document.createElement('details');
    sourceDetails.className = 'sources';
    const sourceSummary = document.createElement('summary');
    sourceSummary.textContent = 'Sources';
    const sourceList = document.createElement('ol');
    entry.sourceKeys.forEach(key => {
      const [label, url] = effectSources[key];
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = url;
      link.textContent = label;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.appendChild(link);
      sourceList.appendChild(item);
    });
    sourceDetails.append(sourceSummary, sourceList);
    content.push(sourceDetails);
    additionalContent.replaceChildren(...content);
  }
  neurotransmitterDetails.hidden = false;
}
neurotransmitterButtons.forEach(button => {
  button.addEventListener('click', () => {
    selectedNeurotransmitter = button.dataset.neurotransmitter;
    neurotransmitterButtons.forEach(option => {
      option.setAttribute('aria-pressed', String(option === button));
    });
    updateNeurotransmitterDetails();
  });
});
drugButtons.forEach(button => {
  button.addEventListener('click', () => {
    selectedDrug = button.dataset.drug;
    drugButtons.forEach(option => {
      option.setAttribute('aria-pressed', String(option === button));
    });
    updateNeurotransmitterDetails();
  });
});
effectsMenu.addEventListener('toggle', updateNeurotransmitterDetails);
neurotransmitterMenu.addEventListener('toggle', () => {
  if (neurotransmitterMenu.open) drugMenu.open = false;
  updateNeurotransmitterDetails();
});
drugMenu.addEventListener('toggle', () => {
  if (drugMenu.open) neurotransmitterMenu.open = false;
  updateNeurotransmitterDetails();
});
// Hemisphere functions from Chapter 2 pp. 88–96; region text approved by the user.
const details = {
  brainstem: { title: 'Brainstem', description: 'The brainstem helps keep breathing and heartbeat going automatically. Its connected circuits also support sleep, alertness, and the signals passing between the brain and body.' },
  hindbrain: { title: 'Hindbrain', description: 'The hindbrain includes the medulla, pons, and cerebellum. Together, these structures support breathing and sleep while helping coordinate balance and smooth movement.' },
  midbrain: { title: 'Midbrain', description: 'The midbrain helps coordinate movement and responses to sights and sounds. It also contains dopamine-producing cells involved in learning which actions lead to important outcomes.' },
  medulla: { title: 'Medulla', description: 'The medulla helps regulate automatic functions such as breathing, heartbeat, and blood pressure. Its reflex circuits also help with swallowing, coughing, and vomiting.' },
  pons: { title: 'Pons', description: 'The pons connects brain regions involved in movement and helps regulate sleep and breathing. It also carries signals between the cerebrum and cerebellum for coordination.' },
  thalamus: { title: 'Thalamus', description: 'The thalamus routes much incoming sensory information toward the cerebral cortex. It also helps regulate attention and alertness, so important signals can reach the right networks.' },
  amygdala: { title: 'Amygdala', description: 'The amygdala helps evaluate emotionally important events, especially possible threats. It can strengthen learning about a frightening cue and contributes to other emotions and social judgments.' },
  hypothalamus: { title: 'Hypothalamus', description: 'The hypothalamus helps keep the body in balance by regulating hunger, thirst, temperature, and hormones. It also participates in stress, sleep, reproduction, and motivated behavior.' },
  hippocampus: { title: 'Hippocampus', description: 'The hippocampus helps form new memories of events and places. It links details of an experience so you can later remember what happened and where.' },
  reticular: { title: 'Reticular formation', description: 'The reticular formation is a broad network through the brainstem. It helps maintain wakefulness and changes how strongly incoming signals capture your attention.' },
  cerebellum: { title: 'Cerebellum', description: 'The cerebellum helps time and fine-tune movement, balance, and posture. It uses sensory feedback to correct a reach and helps movements become smoother with practice.' },
  forebrain: { title: 'Forebrain', description: 'The forebrain includes the cerebral hemispheres and several deeper structures. Its networks support perception, planning, voluntary movement, memory, emotion, and motivation in everyday behavior.' },
  left: {
    title: 'Left hemisphere',
    description: 'The left hemisphere often has a leading role in language, including speaking, reading, and writing. It also contributes to arithmetic and movement on the right side of the body.',
  },
  right: {
    title: 'Right hemisphere',
    description: 'The right hemisphere helps interpret patterns, spatial relationships, and the tone or implied meaning of speech. It also contributes to attention and movement on the left side of the body.',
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
const actionButtons = document.querySelectorAll('[data-action]');
const speakingPanel = document.querySelector('#speaking-panel');
const actionTitle = document.querySelector('#action-title');
const actionSource = document.querySelector('#action-source');
const speakingStepText = document.querySelector('#speaking-step');
const speakingDescription = document.querySelector('#speaking-description');
const speakingRegionsList = document.querySelector('#speaking-regions');
const speakingPrevious = document.querySelector('#speaking-previous');
const speakingPlay = document.querySelector('#speaking-play');
const speakingNext = document.querySelector('#speaking-next');
const speakingBack = document.querySelector('#speaking-back');
const speakingOverlay = new THREE.Group();
speakingOverlay.visible = false;
brain.add(speakingOverlay);
const cortexOverlay = new THREE.Group();
cortexOverlay.visible = false;
brain.add(cortexOverlay);
const cortexRegions = ['cerebral-cortex', 'frontal-lobes', 'parietal-lobes', 'occipital-lobes', 'temporal-lobes', 'motor-cortex', 'somatosensory-cortex'];

function createCortexOverlay() {
  ['left', 'right'].forEach(name => {
    const surface = model.getObjectByName(name);
    if (!surface) return;
    const material = new THREE.ShaderMaterial({
      uniforms: { region: { value: 0 } },
      vertexShader: `varying vec3 pointOnCortex;
        void main() {
          pointOnCortex = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `uniform int region;
        varying vec3 pointOnCortex;
        void main() {
          float y = pointOnCortex.y;
          float z = pointOnCortex.z;
          float coverage = 1.0;
          if (region == 1) coverage = smoothstep(0.10, 0.50, z) * smoothstep(-0.05, 0.28, y);
          if (region == 2) coverage = (1.0 - smoothstep(-0.95, -0.55, z)) * (1.0 - smoothstep(0.05, 0.38, z)) * smoothstep(0.18, 0.48, y);
          if (region == 3) coverage = 1.0 - smoothstep(-1.30, -0.85, z);
          if (region == 4) coverage = (1.0 - smoothstep(0.22, 0.52, y)) * smoothstep(-1.48, -1.08, z) * (1.0 - smoothstep(1.00, 1.38, z));
          if (region == 5) coverage = smoothstep(0.04, 0.20, z) * (1.0 - smoothstep(0.31, 0.48, z)) * smoothstep(0.26, 0.54, y);
          if (region == 6) coverage = smoothstep(-0.32, -0.16, z) * (1.0 - smoothstep(0.04, 0.20, z)) * smoothstep(0.26, 0.54, y);
          if (coverage < 0.02) discard;
          gl_FragColor = vec4(0.10, 0.42, 0.72, 0.89 * coverage);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const overlay = new THREE.Mesh(surface.geometry, material);
    overlay.renderOrder = 2;
    cortexOverlay.add(overlay);
  });
}

function showCortexDescription(entry) {
  cortexDescription.replaceChildren();
  entry.paragraphs.forEach(paragraph => {
    const element = document.createElement('p');
    element.textContent = paragraph;
    cortexDescription.append(element);
  });
  const note = document.createElement('p');
  note.className = 'cortex-note';
  note.textContent = 'Highlighted boundaries are approximate. This model does not mark individual cortical folds or exact functional borders.';
  cortexDescription.append(note);
  const sources = document.createElement('div');
  sources.className = 'sources';
  sources.textContent = 'Sources';
  const list = document.createElement('ol');
  entry.sources.forEach(([label, url]) => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    item.append(link);
    list.append(item);
  });
  sources.append(list);
  cortexDescription.append(sources);
}
const speakingPatches = new Map();
const speakingLocations = {
  wordFrontal: { label: 'Left frontal language area', mesh: 'left', selection: 'left', side: 1, y: .4, z: .9 },
  wordTemporal: { label: 'Left temporal language area', mesh: 'left', selection: 'left', side: 1, y: .05, z: -.7 },
  premotor: { label: 'Left premotor cortex', mesh: 'left', selection: 'left', side: 1, y: .9, z: .5 },
  motorLeft: { label: 'Left motor cortex', mesh: 'left', selection: 'left', side: 1, y: .95, z: .1 },
  motorRight: { label: 'Right motor cortex', mesh: 'right', selection: 'right', side: -1, y: .95, z: .1 },
  brainstem: { label: 'Brainstem', mesh: 'brain-stem', selection: 'brainstem', side: 1, y: -.3, z: -.45 },
  auditoryLeft: { label: 'Left auditory cortex', mesh: 'left', selection: 'left', side: 1, y: .1, z: -.95 },
  auditoryRight: { label: 'Right auditory cortex', mesh: 'right', selection: 'right', side: -1, y: .1, z: -.95 },
  cerebellum: { label: 'Cerebellum', mesh: 'cerebellum', selection: 'cerebellum', side: 1, y: -.35, z: -1.05 },
  visualLeft: { label: 'Left visual cortex', mesh: 'left', selection: 'occipital-lobes', side: 1, y: .7, z: -1.4 },
  visualRight: { label: 'Right visual cortex', mesh: 'right', selection: 'occipital-lobes', side: -1, y: .7, z: -1.4 },
  readingTemporal: { label: 'Left occipitotemporal reading area', mesh: 'left', selection: 'temporal-lobes', side: 1, y: .12, z: -.95 },
  readingParietal: { label: 'Left parietal language area', mesh: 'left', selection: 'parietal-lobes', side: 1, y: .85, z: -.5 },
  readingFrontal: { label: 'Left frontal language area', mesh: 'left', selection: 'frontal-lobes', side: 1, y: .55, z: .85 },
  musicAuditoryLeft: { label: 'Left auditory cortex', mesh: 'left', selection: 'temporal-lobes', side: 1, y: .1, z: -.95 },
  musicAuditoryRight: { label: 'Right auditory cortex', mesh: 'right', selection: 'temporal-lobes', side: -1, y: .1, z: -.95 },
  musicPremotorLeft: { label: 'Left premotor cortex', mesh: 'left', selection: 'frontal-lobes', side: 1, y: .9, z: .5 },
  musicPremotorRight: { label: 'Right premotor cortex', mesh: 'right', selection: 'frontal-lobes', side: -1, y: .9, z: .5 },
  musicMotorLeft: { label: 'Left motor cortex', mesh: 'left', selection: 'motor-cortex', side: 1, y: .95, z: .1 },
  musicMotorRight: { label: 'Right motor cortex', mesh: 'right', selection: 'motor-cortex', side: -1, y: .95, z: .1 },
};
const speakingStages = [
  { title: 'Choose words', description: 'Frontal and temporal language networks help select words and shape a message. They connect the meaning you want to express with a possible spoken phrase.', regions: ['wordFrontal', 'wordTemporal'] },
  { title: 'Plan the sounds', description: 'Premotor cortex prepares a movement pattern for the chosen words. The cerebellum helps time and coordinate the sequence so the sounds flow smoothly.', regions: ['premotor', 'cerebellum'] },
  { title: 'Move the voice and mouth', description: 'Motor cortex helps drive the movements of the lips, tongue, and jaw. Brainstem circuits support the breathing and voice control needed to speak aloud.', regions: ['motorLeft', 'motorRight', 'brainstem'] },
  { title: 'Hear and adjust', description: 'Auditory cortex monitors the sound of your own voice as you speak. That feedback, along with cerebellar timing, helps you adjust the next sounds.', regions: ['auditoryLeft', 'auditoryRight', 'cerebellum'] },
];
const readingStages = [
  { title: 'See the print', description: 'Visual information from the page reaches occipital cortex. Both hemispheres help process the letters and their positions before other regions work out what they mean.', regions: ['visualLeft', 'visualRight'] },
  { title: 'Recognize words', description: 'Left occipitotemporal cortex helps recognize familiar written word forms. This supports quick identification of a printed word without sounding out every letter separately.', regions: ['visualLeft', 'readingTemporal'] },
  { title: 'Link print to language', description: 'Temporal and parietal language networks connect printed words with sounds and meaning. Their contributions depend on the word, reading skill, and task.', regions: ['readingTemporal', 'readingParietal'] },
  { title: 'Understand the sentence', description: 'Frontal and temporal language networks combine the words into a sentence. They help you keep earlier words in mind while interpreting what comes next.', regions: ['readingFrontal', 'readingTemporal'] },
];
const musicStages = [
  { title: 'Hear the sounds', description: 'Auditory cortex in both temporal lobes processes pitch, timing, and other sound features. This lets you hear notes and instruments as a song begins.', regions: ['musicAuditoryLeft', 'musicAuditoryRight'] },
  { title: 'Find the beat', description: 'Auditory and premotor networks help detect a repeating beat and anticipate the next one. Basal ganglia also contribute, though this model does not highlight them.', regions: ['musicAuditoryLeft', 'musicAuditoryRight', 'musicPremotorLeft', 'musicPremotorRight'] },
  { title: 'Predict the timing', description: 'Premotor cortex and cerebellum help estimate when the next beat will arrive. These areas can respond even while you listen without moving.', regions: ['musicPremotorLeft', 'musicPremotorRight', 'cerebellum'] },
  { title: 'Move with the music', description: 'Motor cortex helps drive a tap or sway, and the cerebellum helps keep it timed to the beat. Sensory feedback lets you adjust the next movement.', regions: ['musicMotorLeft', 'musicMotorRight', 'cerebellum'] },
];
const actions = {
  speak: { title: 'Speaking', button: 'Speak', sourceLabel: 'Speech network source', source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4416556/', stages: speakingStages },
  read: { title: 'Reading', button: 'Read', sourceLabel: 'Reading network source', source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4950303/', stages: readingStages },
  music: { title: 'Listening to music', button: 'Listen to music', sourceLabel: 'Music and movement source', source: 'https://www.brainfacts.org/thinking-sensing-and-behaving/movement/2023/how-do-people-move-to-the-beat-110823', stages: musicStages },
};
let activeAction = null;
let speakingActive = false;
let speakingPaused = false;
let speakingStage = 0;
let speakingStageStarted = 0;
let speakingFrame = 0;
let speakingFocus = '';
let speakingWasPlaying = false;

function createSpeakingPatches() {
  model.updateMatrixWorld(true);
  const locator = new THREE.Raycaster();
  Object.entries(speakingLocations).forEach(([name, location]) => {
    const surface = model.getObjectByName(location.mesh);
    if (!surface) return;
    locator.set(new THREE.Vector3(location.side * 3, location.y, location.z), new THREE.Vector3(-location.side, 0, 0));
    const hit = locator.intersectObject(surface, false)[0];
    if (!hit) return;
    const radius = location.mesh === 'brain-stem' ? .26 : .38;
    const material = new THREE.ShaderMaterial({
      uniforms: {
        center: { value: hit.point.clone() },
        radius: { value: radius },
        opacity: { value: .8 },
      },
      vertexShader: `
        varying vec3 surfacePosition;
        void main() {
          surfacePosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 center;
        uniform float radius;
        uniform float opacity;
        varying vec3 surfacePosition;
        void main() {
          float distanceFromCenter = distance(surfacePosition, center);
          float coverage = 1.0 - smoothstep(radius * 0.7, radius, distanceFromCenter);
          if (coverage < 0.02) discard;
          gl_FragColor = vec4(0.92, 0.035, 0.055, opacity * coverage);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const patch = new THREE.Mesh(surface.geometry, material);
    patch.visible = false;
    patch.renderOrder = 3;
    speakingOverlay.add(patch);
    speakingPatches.set(name, { patch, center: hit.point.clone(), radius });
  });
}

function updateSpeakingPatches() {
  const activeRegions = speakingFocus ? [speakingFocus] : activeAction.stages[speakingStage].regions;
  speakingPatches.forEach(({ patch }, name) => {
    patch.visible = activeRegions.includes(name);
    if (patch.visible) patch.material.uniforms.opacity.value = .8;
  });
  render();
}

function showSpeakingStage(index) {
  speakingStage = index;
  speakingStageStarted = performance.now();
  const stage = activeAction.stages[index];
  speakingStepText.textContent = `${index + 1} of ${activeAction.stages.length}: ${stage.title}`;
  speakingDescription.textContent = stage.description;
  speakingPrevious.disabled = index === 0;
  speakingNext.disabled = false;
  speakingNext.textContent = index === activeAction.stages.length - 1 ? 'Restart' : 'Next';
  speakingRegionsList.replaceChildren(...stage.regions.map(name => {
    const item = document.createElement('li');
    item.textContent = speakingLocations[name].label;
    return item;
  }));
  updateSpeakingPatches();
}

function animateSpeaking(now) {
  if (!speakingActive || speakingPaused) return;
  if (now - speakingStageStarted >= 4000) showSpeakingStage((speakingStage + 1) % activeAction.stages.length);
  speakingPatches.forEach(({ patch }) => {
    if (patch.visible) patch.material.uniforms.opacity.value = .15 + .8 * (1 + Math.sin(now * .005)) / 2;
  });
  render();
  speakingFrame = requestAnimationFrame(animateSpeaking);
}

function focusSpeakingRegion(name) {
  const location = speakingLocations[name];
  speakingFocus = name;
  speakingWasPlaying = !speakingPaused;
  speakingPaused = true;
  cancelAnimationFrame(speakingFrame);
  speakingFrame = 0;
  speakingBack.hidden = false;
  speakingStepText.textContent = `Viewing: ${location.label}`;
  const structureTitle = cortexDescriptions[location.selection]?.title || details[location.selection]?.title || location.label;
  speakingDescription.textContent = `This area is highlighted during “${activeAction.stages[speakingStage].title}.” The left menu now shows ${structureTitle.toLowerCase()}. Use Back to return to the whole-brain sequence.`;
  const item = document.createElement('li');
  item.textContent = location.label;
  speakingRegionsList.replaceChildren(item);
  speakingPrevious.disabled = true;
  speakingNext.disabled = true;
  speakingPlay.disabled = true;
  selector.value = location.selection;
  showSection();
  updateSpeakingPatches();
  speakingBack.focus();
}

function backToSpeaking() {
  speakingFocus = '';
  speakingBack.hidden = true;
  selector.value = 'whole';
  showSection();
  speakingPlay.disabled = false;
  speakingPaused = !speakingWasPlaying;
  speakingPlay.textContent = speakingPaused ? 'Play' : 'Pause';
  showSpeakingStage(speakingStage);
  if (!speakingPaused) speakingFrame = requestAnimationFrame(animateSpeaking);
}

function stopSpeaking() {
  speakingActive = false;
  activeAction = null;
  speakingFocus = '';
  cancelAnimationFrame(speakingFrame);
  speakingFrame = 0;
  speakingOverlay.visible = false;
  speakingPanel.hidden = true;
  speakingBack.hidden = true;
  actionButtons.forEach(button => button.setAttribute('aria-pressed', 'false'));
  render();
}

function startSpeaking(actionName) {
  if (!model) return;
  if (speakingActive) stopSpeaking();
  activeAction = actions[actionName];
  speakingActive = true;
  speakingFocus = '';
  speakingPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  selector.value = 'whole';
  showSection();
  speakingOverlay.position.copy(model.position);
  speakingOverlay.visible = true;
  speakingPanel.hidden = false;
  actionTitle.textContent = activeAction.title;
  actionSource.href = activeAction.source;
  actionSource.textContent = activeAction.sourceLabel;
  speakingBack.textContent = `← Back to ${activeAction.button.toLowerCase()}`;
  actionButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.action === actionName)));
  speakingPlay.disabled = false;
  speakingPlay.textContent = speakingPaused ? 'Play' : 'Pause';
  showSpeakingStage(0);
  if (!speakingPaused) speakingFrame = requestAnimationFrame(animateSpeaking);
}

actionButtons.forEach(button => button.addEventListener('click', () => {
  if (speakingActive && activeAction === actions[button.dataset.action]) stopSpeaking();
  else startSpeaking(button.dataset.action);
}));
speakingBack.addEventListener('click', () => {
  backToSpeaking();
  speakingPlay.focus();
});
document.querySelector('#speaking-close').addEventListener('click', () => {
  const button = [...actionButtons].find(option => actions[option.dataset.action] === activeAction);
  stopSpeaking();
  button?.focus();
});
speakingPrevious.addEventListener('click', () => showSpeakingStage(Math.max(0, speakingStage - 1)));
speakingNext.addEventListener('click', () => showSpeakingStage((speakingStage + 1) % activeAction.stages.length));
speakingPlay.addEventListener('click', () => {
  speakingPaused = !speakingPaused;
  speakingPlay.textContent = speakingPaused ? 'Play' : 'Pause';
  if (speakingPaused) {
    cancelAnimationFrame(speakingFrame);
    speakingFrame = 0;
  } else {
    speakingStageStarted = performance.now();
    speakingFrame = requestAnimationFrame(animateSpeaking);
  }
});
function showSection() {
  updateNeurotransmitterDetails();
  brainRegionCurrent.textContent = selector.selectedOptions[0].textContent;
  brainRegionChoices.forEach(choice => {
    if (choice.dataset.brainRegion === selector.value) choice.setAttribute('aria-current', 'true');
    else choice.removeAttribute('aria-current');
  });
  brainGroupingNote.hidden = [...brainRegionChoices].filter(choice => choice.dataset.brainRegion === selector.value).length < 2;
  if (!model) return;
  const selection = selector.value;
  if (speakingActive && speakingFocus && selection === 'whole') {
    backToSpeaking();
    return;
  }
  if (speakingActive && selection !== 'whole' && speakingLocations[speakingFocus]?.selection !== selection) stopSpeaking();
  detailPanel.hidden = selection === 'whole';
  if (selection !== 'whole') {
    const cortexEntry = cortexDescriptions[selection];
    title.textContent = cortexEntry?.title || details[selection].title;
    description.hidden = !!cortexEntry;
    cortexDescription.hidden = !cortexEntry;
    if (cortexEntry) showCortexDescription(cortexEntry);
    else description.textContent = details[selection].description;
  }
  model.position.set(0, 0, 0);
  brain.quaternion.identity();
  brain.updateMatrixWorld(true);
  const bounds = new THREE.Box3();
  const neighbors = adjacentSections[selection] || [];
  const cortexMode = !!cortexDescriptions[selection];
  cortexOverlay.visible = cortexMode;
  if (cortexMode) cortexOverlay.children.forEach(overlay => {
    overlay.material.uniforms.region.value = cortexRegions.indexOf(selection);
  });
  model.traverse(object => {
    if (!object.isMesh) return;
    const tags = object.userData.sections || ['whole'];
    if (cortexMode) {
      const surface = object.name === 'left' || object.name === 'right';
      const context = object.name === 'cerebellum' || object.name === 'brain-stem';
      object.visible = surface || context;
      object.material.transparent = true;
      object.material.opacity = surface ? 0.62 : 0.24;
      object.material.depthWrite = false;
      object.material.color.set('#dba4aa');
      if (surface) bounds.expandByObject(object);
      return;
    }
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
  if (speakingActive) speakingOverlay.position.copy(model.position);
  if (cortexMode) cortexOverlay.position.copy(model.position);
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
  if (selection !== 'whole') requestAnimationFrame(() => {
    scrollToPanelDescription(brainControls, detailPanel);
    scrollToPanelDescription(brainExtraControls, neurotransmitterDetails);
  });
}
function scrollToPanelDescription(container, panel) {
  if (panel.hidden) return;
  const top = panel.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
  container.scrollTo({ top: Math.max(0, top - 16), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
selector.addEventListener('change', showSection);
brainRegionChoices.forEach(choice => {
  choice.addEventListener('click', () => {
    if (selector.disabled) return;
    selector.value = choice.dataset.brainRegion;
    showSection();
  });
});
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
  createSpeakingPatches();
  createCortexOverlay();
  selector.disabled = false;
  brainRegionChoices.forEach(choice => {
    if (choice.tagName === 'BUTTON') choice.disabled = false;
  });
  actionButtons.forEach(button => { button.disabled = false; });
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
  if (event.target.closest('#speaking-panel')) return;
  event.preventDefault();
  setZoom(zoom * Math.exp(-event.deltaY * 0.001));
}, { passive: false });
function rotate(dx, dy) {
  turn.setFromEuler(new THREE.Euler(dy * 0.007, dx * 0.007, 0, 'YXZ'));
  brain.quaternion.premultiply(turn).normalize();
  render();
}
host.addEventListener('pointerdown', event => {
  if (pointerId !== null || event.button !== 0 || event.target.closest('.zoom-controls, .action-buttons, #speaking-panel')) return;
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
    if (speakingActive && !speakingFocus) {
      const activePatches = [...speakingPatches.entries()]
        .filter(([, { patch }]) => patch.visible);
      const patchHit = raycaster.intersectObjects(activePatches.map(([, { patch }]) => patch), false)
        .find(candidate => {
          const entry = activePatches.find(([, { patch }]) => patch === candidate.object);
          const [, { patch, center, radius }] = entry;
          const worldCenter = patch.localToWorld(center.clone());
          return candidate.point.distanceTo(worldCenter) < radius * .9 &&
            (!hit || candidate.distance <= hit.distance + .03);
        });
      if (patchHit) {
        const [name] = activePatches.find(([, { patch }]) => patch === patchHit.object);
        focusSpeakingRegion(name);
        pointerId = null;
        host.style.cursor = 'grab';
        return;
      }
    }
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
