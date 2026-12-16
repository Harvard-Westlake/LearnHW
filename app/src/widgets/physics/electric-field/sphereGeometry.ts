import * as THREE from 'three'
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js'
import type { Distribution } from './physics'
import { addFieldArrows } from './fieldSamples'
import { cutMaterial, inCutaway } from './cutaway'

export type SceneSettings = { arrows: boolean; gaussian: boolean; signs: boolean; cutaway: boolean }
export const DEFAULT_SCENE_SETTINGS: SceneSettings = { arrows: true, gaussian: true, signs: true, cutaway: false }
const GOLD = 0xeda300
const RED = 0xda0016

/** Dispose unique resources once, including ArrowHelper's shared geometry. */
export function disposeScene(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>()
  const materials = new Set<THREE.Material>()
  root.traverse(object => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Line) {
      geometries.add(object.geometry)
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material)
    }
    if (object instanceof CSS2DObject) object.element.remove()
  })
  geometries.forEach(geometry => geometry.dispose())
  materials.forEach(material => material.dispose())
  root.clear()
}

export function label(text: string, position: THREE.Vector3, className = '') {
  const element = document.createElement('span')
  element.className = `ef-scene-label ${className}`
  element.textContent = text
  const object = new CSS2DObject(element)
  object.position.copy(position)
  return object
}

export function radiusLine(radius: number, direction: THREE.Vector3) {
  const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), direction.clone().multiplyScalar(radius)])
  // Keep measurement lines visible through the translucent material and surface.
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: RED, depthTest: false }))
  line.renderOrder = 10
  return line
}

/** Three great circles make each translucent boundary recognizable without a dense wireframe. */
export function boundary(radius: number, color: number, dashed: boolean) {
  const group = new THREE.Group()
  for (let axis = 0; axis < 3; axis++) {
    const points = Array.from({ length: 129 }, (_, i) => {
      const angle = i / 128 * Math.PI * 2
      const a = radius * Math.cos(angle), b = radius * Math.sin(angle)
      return axis === 0 ? new THREE.Vector3(a, b, 0) : axis === 1 ? new THREE.Vector3(a, 0, b) : new THREE.Vector3(0, a, b)
    })
    const material = dashed
      ? new THREE.LineDashedMaterial({ color, dashSize: radius * 0.09, gapSize: radius * 0.045 })
      : new THREE.LineBasicMaterial({ color })
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material)
    line.computeLineDistances()
    if (dashed) { material.depthTest = false; line.renderOrder = 3 }
    group.add(line)
  }
  return group
}

export function surface(radius: number, color: number, opacity: number) {
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }))
}

/** Separate material from Gaussian geometry so only material is cut. */
export function buildSphere(model: Extract<Distribution, { kind: 'solid-sphere' | 'spherical-shell' }>, distance: number, settings: SceneSettings) {
  const group = new THREE.Group()
  const radius = model.radius
  // Keep both diagonals above the xy plane, with opposite x signs. A shallow
  // positive z component keeps them readable in the initial perspective.
  const radiusDirection = new THREE.Vector3(1, 1, 0.25).normalize()
  const observationDirection = new THREE.Vector3(-1, 1, 0.25).normalize()
  const material = new THREE.Group()
  material.add(surface(radius, 0xb7b7b7, 0.22), boundary(radius, 0x000000, false))
  group.add(settings.cutaway ? cutMaterial(material, model) : material)
  group.add(radiusLine(radius, radiusDirection))
  group.add(label(`R = ${radius} m`, radiusDirection.clone().multiplyScalar(radius * 0.65).add(new THREE.Vector3(0, radius * 0.12, 0)), 'ef-radius-label'))
  if (settings.gaussian && distance > 0) {
    group.add(surface(distance, GOLD, 0.07), boundary(distance, GOLD, true))
    group.add(radiusLine(distance, observationDirection))
    group.add(label(`r = ${distance} m`, observationDirection.clone().multiplyScalar(distance * 0.65).add(new THREE.Vector3(0, distance * 0.12, 0)), 'ef-radius-label'))
  }
  // The observation follows its fixed second-octant ray; camera rotation never changes its distance.
  const marker = new THREE.Mesh(new THREE.SphereGeometry(Math.max(radius, distance) * 0.024, 16, 12),
    new THREE.MeshBasicMaterial({ color: GOLD }))
  marker.position.copy(observationDirection).multiplyScalar(distance)
  group.add(marker)
  if (settings.signs && model.charge.value !== 0) {
    // Fixed, sparse volume samples are illustrative marks, not individual charges.
    const samples = [[0.3, 0.35, 0.3], [-0.4, 0.25, 0.25], [0.15, -0.4, 0.3], [-0.25, -0.25, -0.4], [0, 0.5, -0.3], [0.5, 0, -0.3]]
    samples.forEach(point => {
      const position = new THREE.Vector3(...point)
      if (model.kind === 'spherical-shell') position.normalize()
      position.multiplyScalar(radius)
      if (!settings.cutaway || !inCutaway(position, model)) group.add(label(model.charge.value > 0 ? '+' : '−', position, 'ef-charge-sign'))
    })
  }
  if (settings.arrows) addFieldArrows(group, model, distance)
  return group
}

