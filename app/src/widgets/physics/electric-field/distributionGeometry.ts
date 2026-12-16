import * as THREE from 'three'
import { GAUSSIAN_CYLINDER_LENGTH, GAUSSIAN_SLAB_FACE_AREA, type Distribution } from './physics'
import { buildSphere, label, radiusLine, type SceneSettings } from './sphereGeometry'

import { addFieldArrows } from './fieldSamples'
import { cutMaterial, inCutaway } from './cutaway'

const GOLD = 0xeda300
const BLACK = 0x000000
const CYLINDER_CONTINUATION = 0.18
type InfiniteModel = Extract<Distribution, { kind: 'solid-cylinder' | 'slab' }>

/** Only the material is truncated. Gaussian reference dimensions stay in metres
 * and are independent of the displayed material length/width and camera zoom.
 */
export function displaySpan(model: InfiniteModel): number {
  return model.kind === 'solid-cylinder' ? Math.max(3 * model.radius, 1.6) : Math.max(3 * model.halfThickness, 2)
}

export function distributionExtent(model: Distribution, distance: number) {
  distance = Math.max(distance, (model.kind === 'slab' ? model.halfThickness : model.radius) * 1.8)
  switch (model.kind) {
    case 'solid-sphere':
    case 'spherical-shell': return Math.max(model.radius, distance) * 1.3
    case 'solid-cylinder': return Math.hypot(Math.max(model.radius, distance), displaySpan(model) * (0.5 + CYLINDER_CONTINUATION)) * 1.3
    case 'slab': return Math.hypot(Math.max(model.halfThickness, distance), displaySpan(model) / Math.SQRT2) * 1.3
  }
}

/** Dashed, depth-independent Gaussian edges preserve solid black material
 * outlines in the gaps, including coincident side walls or pillbox faces.
 */
function outlinedSurface(geometry: THREE.BufferGeometry, gaussian: boolean, scale: number) {
  const group = new THREE.Group()
  group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: gaussian ? GOLD : 0xb7b7b7, transparent: true,
    opacity: gaussian ? 0.07 : 0.22, depthWrite: false, side: THREE.DoubleSide,
  })))
  const edges = new THREE.EdgesGeometry(geometry, 25)
  const material = gaussian
    ? new THREE.LineDashedMaterial({ color: GOLD, dashSize: scale * 0.09, gapSize: scale * 0.045, depthTest: false })
    : new THREE.LineBasicMaterial({ color: BLACK })
  const lines = new THREE.LineSegments(edges, material)
  lines.computeLineDistances()
  lines.renderOrder = gaussian ? 3 : 0
  group.add(lines)
  return group
}

function cylinder(radius: number, length: number, gaussian: boolean) {
  const group = outlinedSurface(new THREE.CylinderGeometry(radius, radius, length, 64), gaussian, radius)
  // Four axial lines distinguish the curved side wall from the flat end caps.
  for (const angle of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
    const x = radius * Math.cos(angle), z = radius * Math.sin(angle)
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, -length / 2, z), new THREE.Vector3(x, length / 2, z),
    ])
    const material = gaussian
      ? new THREE.LineDashedMaterial({ color: GOLD, dashSize: radius * 0.09, gapSize: radius * 0.045, depthTest: false })
      : new THREE.LineBasicMaterial({ color: BLACK })
    const line = new THREE.Line(geometry, material)
    line.computeLineDistances()
    line.renderOrder = gaussian ? 3 : 0
    group.add(line)
  }
  return group
}

function addMeasurement(group: THREE.Group, value: number, direction: THREE.Vector3, name: string) {
  group.add(radiusLine(value, direction))
  group.add(label(`${name} = ${value} m`, direction.clone().multiplyScalar(value * 0.9)
    .add(new THREE.Vector3(0, value * (direction.x > 0 ? -0.3 : 0.3), 0)), 'ef-radius-label'))
}

function addContinuation(group: THREE.Group, start: THREE.Vector3, direction: THREE.Vector3, length: number) {
  group.add(new THREE.ArrowHelper(direction, start, length, BLACK, length * 0.3, length * CYLINDER_CONTINUATION))
}

/** Sparse signs illustrate a uniform distribution, not individual particles. */
function addSamples(group: THREE.Group, model: InfiniteModel, distance: number, settings: SceneSettings) {
  const size = model.kind === 'slab' ? model.halfThickness : model.radius
  if (settings.signs && model.charge.value !== 0) {
    const samples = model.kind === 'slab'
      ? [[0.3 * size, 0.3, 0.3], [-0.4 * size, -0.3, 0.25], [0, 0.4, -0.3], [0.2 * size, -0.4, -0.3]]
      : [[0.3 * size, 0.3, 0.3 * size], [-0.4 * size, -0.3, 0.25 * size], [0, 0.4, -0.3 * size], [0.2 * size, -0.4, -0.3 * size]]
    samples.forEach(point => {
      const position = new THREE.Vector3(...point)
      if (!settings.cutaway || !inCutaway(position, model)) group.add(label(model.charge.value > 0 ? '+' : '−', position, 'ef-charge-sign'))
    })
  }
  if (settings.arrows) addFieldArrows(group, model, distance)
}

export function buildDistribution(model: Distribution, distance: number, settings: SceneSettings) {
  if (model.kind === 'solid-sphere' || model.kind === 'spherical-shell') return buildSphere(model, distance, settings)
  const group = new THREE.Group()
  const slab = model.kind === 'slab'
  const size = slab ? model.halfThickness : model.radius
  const radiusDirection = new THREE.Vector3(1, 0, slab ? 0 : 0.35).normalize()
  const observationDirection = new THREE.Vector3(-1, 0, slab ? 0 : 0.35).normalize()
  if (model.kind === 'solid-cylinder') {
    const length = displaySpan(model)
    const material = cylinder(size, length, false)
    group.add(settings.cutaway ? cutMaterial(material, model, length) : material)
    if (settings.gaussian && distance > 0) {
      group.add(cylinder(distance, GAUSSIAN_CYLINDER_LENGTH, true))
    }
    for (const sign of [-1, 1]) addContinuation(group, new THREE.Vector3(0, sign * length / 2, 0), new THREE.Vector3(0, sign, 0), length * CYLINDER_CONTINUATION)
  } else {
    const width = displaySpan(model)
    const material = outlinedSurface(new THREE.BoxGeometry(2 * size, width, width), false, size)
    group.add(settings.cutaway ? cutMaterial(material, model, width) : material)
    if (settings.gaussian && distance > 0) {
      const side = Math.sqrt(GAUSSIAN_SLAB_FACE_AREA)
      group.add(outlinedSurface(new THREE.BoxGeometry(2 * distance, side, side), true, Math.max(distance, side)))
    }
    // Continuation lies within the slab plane, never along its finite thickness.
    for (const axis of [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]) {
      for (const sign of [-1, 1]) addContinuation(group, axis.clone().multiplyScalar(sign * width / 2), axis.clone().multiplyScalar(sign), width * 0.14)
    }
  }
  addMeasurement(group, size, radiusDirection, slab ? 'a' : 'R')
  if (settings.gaussian && distance > 0) addMeasurement(group, distance, observationDirection, 'r')
  const marker = new THREE.Mesh(new THREE.SphereGeometry(Math.max(size, distance) * 0.024, 16, 12), new THREE.MeshBasicMaterial({ color: GOLD }))
  marker.position.copy(observationDirection).multiplyScalar(distance)
  group.add(marker)
  addSamples(group, model, distance, settings)
  return group
}
