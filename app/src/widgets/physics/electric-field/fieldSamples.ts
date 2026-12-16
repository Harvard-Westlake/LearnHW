import * as THREE from 'three'
import { calculate, type Distribution } from './physics'

/** Sample both sides of the material and the observation, excluding the shell's
 * undefined boundary. Normalize before taking logs to support extreme charges. */
export function fieldSamples(model: Distribution, distance: number) {
  const size = model.kind === 'slab' ? model.halfThickness : model.radius
  const distances = [...new Set([size * 0.35, size * 0.7, size * 1.25, size * 1.8, distance])]
    .filter(r => r > 0 && !(model.kind === 'spherical-shell' && r === size)).sort((a, b) => a - b)
  const samples = distances.map(r => ({ distance: r, ...calculate(model, r) }))
  const peak = Math.max(...samples.map(sample => sample.fieldMagnitude))
  return samples.filter(sample => sample.fieldMagnitude > 0).map(sample => ({
    distance: sample.distance, magnitude: sample.fieldMagnitude, sign: Math.sign(sample.signedField),
    length: size * 0.32 * Math.log1p(9 * (sample.fieldMagnitude / peak)) / Math.log(10),
  }))
}

export function addFieldArrows(group: THREE.Group, model: Distribution, distance: number) {
  const directions = model.kind === 'slab' ? [[1, 0, 0], [-1, 0, 0]]
    : model.kind === 'solid-cylinder' ? [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]
      : [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
  if (model.kind === 'solid-sphere' || model.kind === 'spherical-shell') {
    // Add a diagonal through each octant, alongside the existing axis rays.
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) directions.push([x, y, z])
  }
  for (const sample of fieldSamples(model, distance)) {
    for (const point of directions) {
      // Unit rays keep diagonal samples at the same physical radius as axis samples.
      const radial = new THREE.Vector3(...point).normalize()
      const arrow = new THREE.ArrowHelper(radial.clone().multiplyScalar(sample.sign),
        radial.clone().multiplyScalar(sample.distance), sample.length, 0x539adc, sample.length * 0.28, sample.length * 0.16)
      arrow.userData.fieldSample = sample
      group.add(arrow)
    }
  }
}
