import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js'
import type { Distribution } from './physics'
import { disposeScene, type SceneSettings } from './sphereGeometry'
import { buildDistribution, distributionExtent } from './distributionGeometry'
import SceneEquation from './SceneEquation'
import FallbackScene from './FallbackScene'

type Props = {
  model: Distribution
  distance: number
  settings: SceneSettings
  resetView: number
}

/** Own renderer/camera once per mount. Parameter edits replace only scene content.
 * Render on interaction/resize, with no animation loop or automatic rotation.
 */
export default function DistributionScene({ model, distance, settings, resetView }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const runtime = useRef<ReturnType<typeof createScene> | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  useEffect(() => {
    if (unavailable) return
    const element = host.current!
    const failed = () => setUnavailable(true)
    try {
      runtime.current = createScene(element, failed)
    } catch {
      failed()
    }
    return () => { runtime.current?.dispose(); runtime.current = null }
  }, [unavailable])
  useEffect(() => {
    runtime.current?.update(model, distance, settings)
  }, [model, distance, settings])
  useEffect(() => { runtime.current?.reset() }, [resetView])
  const size = model.kind === 'slab' ? model.halfThickness : model.radius
  const infinite = model.kind === 'solid-cylinder' || model.kind === 'slab'
  const shell = model.kind === 'spherical-shell'
  const name = model.kind === 'slab' ? 'Infinite slab' : model.kind === 'solid-cylinder' ? 'Infinite solid cylinder' : shell ? 'Thin spherical shell' : 'Uniform solid sphere'
  const description = `${name}: ${model.kind === 'slab' ? 'half-thickness' : 'radius'} ${size} m. Observation distance ${distance} m, ${distance < size ? 'inside' : distance === size ? 'at the material boundary' : 'outside'}. ${distance === 0 ? 'The field is zero by symmetry.' : model.charge.value === 0 ? 'Zero charge; no field arrows or charge signs.' : shell && distance < size ? 'Inside the shell the field is zero.' : model.charge.value > 0 ? 'Positive charge; field points outward.' : 'Negative charge; field points inward.'}`
  return <>
    <div className="ef-scene" ref={host} aria-label={description} role="group" hidden={unavailable} />
    {unavailable && <>
      <p role="status" className="small">3D rendering is unavailable or its context was lost. This live 2D cross-section uses the same physics; controls, results, graph, and teaching content remain available.</p>
      <FallbackScene model={model} distance={distance} settings={settings} />
    </>}
    {!unavailable && <p className="small ef-scene-help" id="ef-camera-help">Drag to rotate · scroll or pinch to zoom · arrow keys to rotate · + / − to zoom.</p>}
    <p className="small ef-scene-key">Red lines: {model.kind === 'slab' ? 'half-thickness a' : 'radius R'} and observation distance r · black: charged material · gold dashed: Gaussian surface · blue: field at several distances, including r where nonzero. Signs represent uniform charge, not individual particles.</p>
    <p className="small">Arrow length = 0.32 × object size × log₁₀(1 + 9 |E| / Eₘₐₓ), where Eₘₐₓ is the largest sampled magnitude in this view. Lengths are compressed for comparison within this view; they rescale after edits. Zero-field samples have no arrows. Object size means {model.kind === 'slab' ? 'half-thickness a' : 'radius R'}.</p>
    {!unavailable && settings.cutaway && <p className="small">Cutaway: {model.kind === 'slab' ? 'the front half of the displayed slab is removed' : 'a fixed quarter of the material is removed'}. {shell ? 'The opening shows the empty interior; the shell has no solid cross-section.' : 'Gray cross-sections show charged material.'} This is a viewing aid; charge, field calculations, and the full Gaussian surface are unchanged. Rotate to inspect the opening.</p>}
    {infinite && <p className="small"><strong>{name} · truncated display.</strong> {unavailable && model.kind === 'solid-cylinder' ? 'Material extends infinitely out of the cross-section' : 'Black continuation arrows indicate material extending to infinity'}{model.kind === 'slab' ? ' in both directions within its plane' : ' along the axis'}. Rendered edges introduce no physical end effects. {model.kind === 'slab' ? 'The Gaussian pillbox is centered on the midplane, with faces at ±r and area 1 m² per face.' : 'The coaxial Gaussian cylinder is centered on the axis and has length 1 m, with ends at ±0.5 m.'}</p>}
    {shell && <p className="small">Charge lies only on the thin shell surface; its interior is empty. The concentric gold sphere is a mathematical Gaussian surface.</p>}
    {distance === 0 && <p className="small" role="status">At r = 0 {model.kind === 'slab' ? 'the pillbox faces coincide on the midplane' : model.kind === 'solid-cylinder' ? 'the Gaussian cylinder collapses onto its axis' : 'the Gaussian sphere collapses to the center'}; no finite Gaussian surface is drawn. Arrows at other distances may remain visible. The field is zero by symmetry.</p>}
    {distance === size && <p className="small">At r = {model.kind === 'slab' ? 'a' : 'R'} the {model.kind === 'slab' ? 'pillbox faces coincide with the slab faces' : model.kind === 'solid-cylinder' ? 'Gaussian side wall coincides with the material side wall' : 'material and Gaussian boundaries coincide'}. Solid black outlines identify material; gold dashes identify the mathematical Gaussian surface.</p>}
    <SceneEquation kind={model.kind} />
  </>
}

/** Set up the renderer and camera, then attach resize/input listeners.
 * The returned controller keeps React updates separate from resource ownership;
 * dispose reverses every subscription and releases GPU and label resources.
 */
function createScene(host: HTMLDivElement, failed: () => void) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.localClippingEnabled = true
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setClearColor(0xffffff, 1)
  const labels = new CSS2DRenderer()
  labels.domElement.className = 'ef-scene-labels'
  const canvas = renderer.domElement
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', '3D distribution camera')
  canvas.setAttribute('aria-describedby', 'ef-camera-help')
  host.append(canvas, labels.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(38, 1, 0.001, 1000)
  camera.position.set(3.6, 2.5, 5)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = false
  controls.minDistance = 0.6
  controls.maxDistance = 40
  // One-finger touch rotates; two fingers zoom. No camera motion until requested.
  controls.touches.ONE = THREE.TOUCH.ROTATE
  controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE
  let content = new THREE.Group()
  let lost = false
  scene.add(content)
  const render = () => {
    if (lost) return
    try {
      renderer.render(scene, camera)
      labels.render(scene, camera)
    } catch {
      // Stop rendering immediately; React switches to SVG and disposes this runtime.
      lost = true
      failed()
    }
  }
  const resize = () => {
    const width = Math.max(host.clientWidth, 1), height = Math.max(host.clientHeight, 1)
    renderer.setSize(width, height, false)
    labels.setSize(width, height)
    // Preserve the user's zoom factor while fitting changes in aspect ratio.
    const previousFit = Math.sin(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(camera.aspect, 1)))
    const nextFit = Math.sin(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(width / height, 1)))
    camera.position.multiplyScalar(previousFit / nextFit)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    render()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  controls.addEventListener('change', render)
  const keydown = (event: KeyboardEvent) => {
    const spherical = new THREE.Spherical().setFromVector3(camera.position)
    if (event.key === 'ArrowLeft') spherical.theta -= 0.12
    else if (event.key === 'ArrowRight') spherical.theta += 0.12
    else if (event.key === 'ArrowUp') spherical.phi -= 0.12
    else if (event.key === 'ArrowDown') spherical.phi += 0.12
    else if (event.key === '+' || event.key === '=') spherical.radius /= 1.12
    else if (event.key === '-') spherical.radius *= 1.12
    else return
    event.preventDefault()
    spherical.makeSafe()
    spherical.radius = THREE.MathUtils.clamp(spherical.radius, controls.minDistance, controls.maxDistance)
    camera.position.setFromSpherical(spherical)
    controls.update()
  }
  const contextLost = (event: Event) => { event.preventDefault(); lost = true; failed() }
  canvas.addEventListener('keydown', keydown)
  canvas.addEventListener('webglcontextlost', contextLost)
  resize()
  return {
    update(model: Props['model'], distance: number, settings: SceneSettings) {
      scene.remove(content)
      disposeScene(content)
      content = buildDistribution(model, distance, settings)
      // Scale the entire physical scene together. Camera orientation and zoom
      // survive edits, while large r and small R stay within clipping planes.
      const extent = distributionExtent(model, distance)
      content.scale.setScalar(1 / extent)
      scene.add(content)
      render()
    },
    reset() {
      // Account for the narrower vertical/horizontal field of view.
      const halfFov = THREE.MathUtils.degToRad(camera.fov / 2)
      const fit = 1.15 / Math.sin(Math.atan(Math.tan(halfFov) * Math.min(camera.aspect, 1)))
      camera.position.set(3.6, 2.5, 5).normalize().multiplyScalar(fit)
      controls.target.set(0, 0, 0)
      controls.update()
      render()
    },
    dispose() {
      observer.disconnect()
      canvas.removeEventListener('keydown', keydown)
      canvas.removeEventListener('webglcontextlost', contextLost)
      controls.removeEventListener('change', render)
      controls.dispose()
      disposeScene(content)
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
      labels.domElement.remove()
    },
  }
}
