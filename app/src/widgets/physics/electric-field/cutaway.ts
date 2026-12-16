import * as THREE from 'three'
import type { Distribution } from './physics'

/** Clip only charged material. Origin planes survive uniform scene scaling and
 * stay fixed as the camera rotates. Gaussian geometry is a separate subtree. */
export function cutMaterial(material: THREE.Group, model: Distribution, span = 0) {
  const slab = model.kind === 'slab'
  const planes = slab ? [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)]
    : [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)]
  material.traverse(object => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Line)) return
    for (const item of Array.isArray(object.material) ? object.material : [object.material]) {
      item.clippingPlanes = planes
      item.clipIntersection = !slab
    }
  })
  if (model.kind === 'spherical-shell') {
    // Outline the opening; a thin shell has no solid charged cross-section.
    for (const axis of ['x', 'z'] as const) {
      const points = Array.from({ length: 65 }, (_, i) => {
        const angle = i / 64 * Math.PI
        return axis === 'x' ? new THREE.Vector3(0, model.radius * Math.cos(angle), model.radius * Math.sin(angle))
          : new THREE.Vector3(model.radius * Math.sin(angle), model.radius * Math.cos(angle), 0)
      })
      material.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0 })))
    }
    return material
  }
  const size = model.kind === 'slab' ? model.halfThickness : model.radius
  const shape = new THREE.Shape()
  if (model.kind === 'solid-sphere') {
    shape.moveTo(0, -size)
    shape.absarc(0, 0, size, -Math.PI / 2, Math.PI / 2, false)
    shape.closePath()
  } else {
    shape.moveTo(slab ? -size : 0, -span / 2)
    shape.lineTo(size, -span / 2)
    shape.lineTo(size, span / 2)
    shape.lineTo(slab ? -size : 0, span / 2)
    shape.closePath()
  }
  // Neutral cut faces are viewing aids, not new physical charged boundaries.
  for (let axis = 0; axis < (slab ? 1 : 2); axis++) {
    const face = new THREE.Group()
    face.add(new THREE.Mesh(new THREE.ShapeGeometry(shape, 48), new THREE.MeshBasicMaterial({
      color: 0xb7b7b7, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide,
    })))
    face.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(shape.getPoints(48)), new THREE.LineBasicMaterial({ color: 0 })))
    if (axis === 1) face.rotation.y = -Math.PI / 2
    material.add(face)
  }
  return material
}

export function inCutaway(point: THREE.Vector3, model: Distribution) {
  return model.kind === 'slab' ? point.z > 0 : point.x > 0 && point.z > 0
}
