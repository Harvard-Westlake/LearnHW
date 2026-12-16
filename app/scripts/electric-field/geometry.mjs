/** Runs inside Vite's browser module environment, with real Three.js and DOM
 * labels. Inspect geometry before normalization to verify SI reference measures.
 */
export async function verifyGeometry() {
  const THREE = await import('three')
  const { buildDistribution, distributionExtent } = await import('/src/widgets/physics/electric-field/distributionGeometry.ts')
  const { disposeScene, DEFAULT_SCENE_SETTINGS } = await import('/src/widgets/physics/electric-field/sphereGeometry.ts')
  const { defaultDistribution, calculate } = await import('/src/widgets/physics/electric-field/physics.ts')
  const { inCutaway } = await import('/src/widgets/physics/electric-field/cutaway.ts')
  const check = (value, message) => { if (!value) throw new Error(message) }
  let cases = 0, resources = 0
  for (const kind of ['solid-sphere', 'spherical-shell', 'solid-cylinder', 'slab']) {
    for (const size of [0.1, 1, 5]) for (const distance of [0, 0.05, size * 0.999, size, size * 1.001, 15]) {
      if (kind === 'spherical-shell' && distance === size) continue
      for (const charge of [-1e-9, 0, 1e-9]) for (const cutaway of [false, true]) {
        const model = { ...defaultDistribution(kind), charge: { mode: 'charge', value: charge },
          ...(kind === 'slab' ? { halfThickness: size } : { radius: size }) }
        const group = buildDistribution(model, distance, { ...DEFAULT_SCENE_SETTINGS, cutaway })
        const geometries = new Map(), materials = new Map(), labels = [], subscriptions = []
        let arrows = 0, clipped = 0, gaussian = 0
        group.updateMatrixWorld(true)
        try {
          group.traverse(object => {
            if (object.userData.fieldSample) {
              const sample = object.userData.fieldSample
              check(sample.magnitude === calculate(model, sample.distance).fieldMagnitude, 'Analytic arrow magnitude')
              check(sample.sign === Math.sign(charge), 'Arrow polarity')
              check(sample.length > 0 && Number.isFinite(sample.length), 'Arrow length')
              arrows++
            }
            if (object.element) {
              labels.push(object.element)
              // Attach labels so removal tests exercise their actual DOM lifetime.
              document.body.append(object.element)
              if (object.element.classList.contains('ef-charge-sign')) {
                check(!cutaway || !inCutaway(object.position, model), 'Sign in removed material')
                if (kind === 'spherical-shell') check(Math.abs(object.position.length() - size) < 1e-10, 'Shell sign on surface')
              }
            }
            if (!object.isMesh && !object.isLine) return
            const materialList = Array.isArray(object.material) ? object.material : [object.material]
            for (const material of materialList) {
              if (!materials.has(material)) {
                materials.set(material, 0)
                const listener = () => materials.set(material, materials.get(material) + 1)
                material.addEventListener('dispose', listener)
                subscriptions.push([material, listener])
              }
              if (material.clippingPlanes?.length) clipped++
              if (material.color?.getHex() === 0xeda300) {
                check(!material.clippingPlanes?.length, 'Gaussian surface must remain whole')
                if (material.isLineDashedMaterial) gaussian++
                if (object.geometry.type === 'CylinderGeometry') {
                  check(object.geometry.parameters.height === 1, 'Gaussian cylinder length')
                  check(object.position.y === 0, 'Centered Gaussian cylinder')
                }
                if (object.geometry.type === 'BoxGeometry') {
                  const { width, height, depth } = object.geometry.parameters
                  check(width === 2 * distance && height * depth === 1, 'Symmetric 1 m² pillbox faces')
                  check(object.position.length() === 0, 'Centered pillbox')
                }
              }
            }
            const geometry = object.geometry
            if (!geometries.has(geometry)) {
              geometries.set(geometry, 0)
              const listener = () => geometries.set(geometry, geometries.get(geometry) + 1)
              geometry.addEventListener('dispose', listener)
              subscriptions.push([geometry, listener])
            }
            const positions = geometry.attributes.position
            for (let i = 0; i < positions.count; i++) {
              const point = new THREE.Vector3().fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld)
              check(Number.isFinite(point.length()), 'Finite geometry')
              check(point.length() <= distributionExtent(model, distance) * 1.01, `Framed geometry: ${kind}`)
            }
          })
          check(charge === 0 ? arrows === 0 : arrows > 0, 'Zero charge omits arrows')
          check(cutaway ? clipped > 0 : clipped === 0, 'Cutaway clips only when enabled')
          check(distance === 0 ? gaussian === 0 : gaussian > 0, 'Degenerate Gaussian boundary omitted')
        } finally {
          disposeScene(group)
          subscriptions.forEach(([resource, listener]) => resource.removeEventListener('dispose', listener))
        }
        check([...geometries.values(), ...materials.values()].every(count => count === 1), 'Unique resources disposed exactly once')
        check(labels.every(element => !element.isConnected), 'Labels removed')
        check(group.children.length === 0, 'Scene cleared')
        resources += geometries.size + materials.size
        cases++
      }
    }
  }
  return { cases, resources, passed: true }
}
