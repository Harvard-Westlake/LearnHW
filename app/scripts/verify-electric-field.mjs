import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { connectBrowser } from './electric-field/browser.mjs'

const { values } = parseArgs({ options: {
  url: { type: 'string', default: 'http://127.0.0.1:5180' },
  cdp: { type: 'string', default: 'http://127.0.0.1:9224' },
  report: { type: 'string', default: join(tmpdir(), 'learnhw-phase11-report.json') },
} })
let browser, send, run, settle, waitFor, set, click, key
const kinds = ['solid-sphere', 'spherical-shell', 'solid-cylinder', 'slab']
const report = { started: new Date().toISOString(), geometry: null, interactions: [], resilience: [], navigation: [], exceptions: [] }
const read = selector => run(selector => document.querySelector(selector).value, selector)
const reset = () => click('.controls .primary')
const sceneSelector = mode => mode === 'webgl' ? '.ef-scene canvas' : '.ef-fallback'

/** Independent numeric oracle, applied to rendered readouts rather than calling
 * the production calculator. Display tolerances allow four significant figures.
 */
async function verifyReadouts(kind, charge, size, distance) {
  report.current = { kind, charge, size, distance }
  const epsilon = 8.8541878128e-12
  const fraction = Math.min(distance / size, 1)
  const exponent = kind === 'solid-sphere' ? 3 : kind === 'slab' ? 1 : 2
  const enclosed = kind === 'spherical-shell' ? distance < size ? 0 : charge : charge * fraction ** exponent
  const area = kind === 'slab' ? 2 : kind === 'solid-cylinder' ? 2 * Math.PI * distance : 4 * Math.PI * distance ** 2
  const expected = [distance === 0 ? 0 : Math.abs(enclosed * 1e-9 / (epsilon * area)), enclosed, enclosed * 1e-9 / epsilon]
  const displayed = await run(() => [...document.querySelectorAll('.metric-value')].map(element =>
    Number(element.firstChild.textContent.trim().replace('−', '-'))))
  assert.equal(displayed.length, 3, await run(() => `${location.href}: ${document.body.innerText.slice(0, 500)}`))
  displayed.forEach((value, index) => {
    if (expected[index] === 0) assert.equal(value, 0)
    else assert.ok(Math.abs(value / expected[index] - 1) < 0.0006, `${kind} readout ${index}: ${value} vs ${expected[index]}`)
  })
  const graph = await run(() => {
    const graph = document.querySelector('.graph')
    const point = graph.querySelector('circle:last-child')
    return { distance: Number(graph.getAttribute('aria-valuenow')), text: graph.getAttribute('aria-valuetext'),
      marker: [Number(point.getAttribute('cx')), Number(point.getAttribute('cy'))],
      finite: ![...graph.querySelectorAll('*')].some(element => [...element.attributes].some(attribute => /NaN|Infinity/.test(attribute.value))) }
  })
  assert.equal(graph.distance, distance)
  assert.ok(graph.text.includes('N/C') && graph.finite)
  assert.ok(graph.marker.every(Number.isFinite))
  return displayed
}

async function navigate(mode) {
  await send('Page.navigate', { url: `${values.url}/physics/electric-field` })
  await waitFor(sceneSelector(mode))
  await settle()
}

/** Give each fixture its own tab and renderer lifetime. The large geometry
 * stress test must not retain its module/heap state in the interaction fixture.
 */
async function inFreshTab(mode, verify) {
  browser = await connectBrowser(values.cdp)
  ;({ send, run, settle, waitFor, set, click, key } = browser)
  try {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${instrumentLifetime.toString()})()` })
    if (mode === 'fallback') {
      await send('Page.addScriptToEvaluateOnNewDocument', { source: `const original = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(type,...args) { return /webgl/i.test(type) ? null : original.call(this,type,...args) }` })
    }
    await navigate(mode)
    return await verify()
  } finally {
    report.exceptions.push(...browser.exceptions)
    await browser.close().catch(error => {
      report.cleanupErrors ??= []
      report.cleanupErrors.push(error.stack)
    })
  }
}

/** Full journeys are repeated in both renderers at representative breakpoints. */
async function verifyInteractions(mode, width) {
  await send('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: width < 500 })
  for (const kind of kinds) {
    report.stage = `${mode} ${width}px ${kind}`
    await reset()
    await set('#ef-model', kind)
    for (const parameter of ['charge', 'size', 'distance']) {
      const initial = Number(await read(`#ef-${parameter}`))
      await key(`.controls .field:has(#ef-${parameter}) input[type=range]`, 'ArrowRight')
      assert.ok(Math.abs(Number(await read(`#ef-${parameter}`)) - initial - 0.01) < 1e-10)
    }
    await set('#ef-charge', '-2.3456789')
    await set('#ef-size', '1.23456789')
    await set('#ef-distance', '0.3456789')
    assert.equal(await read('#ef-charge'), '-2.3456789')
    assert.equal(await read('#ef-size'), '1.23456789')
    assert.equal(await read('#ef-distance'), '0.3456789')
    await verifyReadouts(kind, -2.3456789, 1.23456789, 0.3456789)
    await set('#ef-size', '2')
    assert.equal(await read('#ef-charge'), '-2.3456789')
    await verifyReadouts(kind, -2.3456789, 2, 0.3456789)
    for (const charge of ['-1', '0', '1']) {
      await set('#ef-charge', charge)
      for (const distance of ['0', '0.5', '1.9999999', '2.0000001', '15']) {
        await set('#ef-distance', distance)
        await verifyReadouts(kind, Number(charge), 2, Number(distance))
      }
    }
    // Exact continuous boundaries are valid; the thin shell rejects distance
    // and size edits that would place the Gaussian surface on the charge sheet.
    if (kind !== 'spherical-shell') {
      await set('#ef-distance', '2')
      await verifyReadouts(kind, 1, 2, 2)
    } else {
      await set('#ef-distance', '2')
      assert.equal(await run(() => document.querySelector('#ef-distance').getAttribute('aria-invalid')), 'true')
      await verifyReadouts(kind, 1, 2, 15)
      await set('#ef-distance', '1.99')
      await key('.graph', 'ArrowRight')
      assert.equal(Number(await read('#ef-distance')), 2.01)
      await set('#ef-size', '2.01')
      assert.equal(await run(() => document.querySelector('#ef-size').getAttribute('aria-invalid')), 'true')
      await set('#ef-size', '2')
    }
    await set('#ef-distance', '1.5')
    const before = await verifyReadouts(kind, 1, 2, 1.5)
    for (const [parameter, draft] of [['charge', '1e309'], ['size', '0'], ['distance', '16']]) {
      await set(`#ef-${parameter}`, draft)
      assert.equal(await run(parameter => document.querySelector(`#ef-${parameter}`).getAttribute('aria-invalid'), parameter), 'true')
      assert.deepEqual(await verifyReadouts(kind, 1, 2, 1.5), before)
    }
    const other = kind === 'slab' ? 'solid-sphere' : 'slab'
    await set('#ef-model', other)
    await set('#ef-charge', '-8')
    await set('#ef-model', kind)
    assert.deepEqual(await Promise.all(['charge', 'size', 'distance'].map(parameter => read(`#ef-${parameter}`))), ['1e309', '0', '16'])
    assert.deepEqual(await verifyReadouts(kind, 1, 2, 1.5), before)
    await set('#ef-charge', '1'); await set('#ef-size', '2'); await set('#ef-distance', '1.5')
    await verifyGraphTools(kind)
    if (width === 390) await verifyPointerSelection(kind)
    await verifyViewSettings(mode)
    await reset()
    for (const restored of kinds) {
      await set('#ef-model', restored)
      assert.deepEqual(await Promise.all(['charge', 'size', 'distance'].map(parameter => read(`#ef-${parameter}`))), ['1', '1', '1.5'])
    }
    await reset()
    const layout = await run(() => ({ overflow: document.documentElement.scrollWidth > innerWidth,
      mathErrors: document.querySelectorAll('.katex-error').length,
      finiteLabels: [...document.querySelectorAll('.ef-scene-label')].every(element => !/NaN|Infinity/.test(element.style.transform)) }))
    assert.deepEqual(layout, { overflow: false, mathErrors: 0, finiteLabels: true })
    report.interactions.push({ mode, width, kind, passed: true })
    console.log(`Passed ${mode} ${width}px ${kind}`)
  }
}

/** Use browser-dispatched input, not synthetic DOM events, to exercise pointer
 * capture and the browser's touch-action arbitration with vertical page scroll.
 */
async function verifyPointerSelection(kind) {
  await run(() => document.querySelector('.graph').scrollIntoView({ block: 'center', behavior: 'instant' }))
  const box = await run(() => {
    const rect = document.querySelector('.graph').getBoundingClientRect()
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
  })
  const x = box.x + box.width * 0.7, y = box.y + box.height * 0.5
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x + 20, y, button: 'left', buttons: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x + 20, y, button: 'left', buttons: 0, clickCount: 1 })
  await settle()
  const mouseDistance = Number(await read('#ef-distance'))
  assert.notEqual(mouseDistance, 15)
  await verifyReadouts(kind, 100, 2, mouseDistance)
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  const touch = (type, x, y) => send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
  })
  try {
    await touch('touchStart', x, y)
    for (let step = 1; step <= 8; step++) {
      await touch('touchMove', x - step * 5, y)
      await new Promise(resolve => setTimeout(resolve, 20))
    }
    await touch('touchEnd')
    await settle()
    const touchDistance = Number(await read('#ef-distance'))
    assert.notEqual(touchDistance, mouseDistance)
    await verifyReadouts(kind, 100, 2, touchDistance)
    const scroll = await run(() => scrollY)
    await touch('touchStart', x, y)
    for (let step = 1; step <= 8; step++) {
      await touch('touchMove', x, y - step * 12)
      await new Promise(resolve => setTimeout(resolve, 20))
    }
    await touch('touchEnd')
    await settle()
    assert.equal(Number(await read('#ef-distance')), touchDistance)
    assert.ok(await run(() => scrollY) > scroll)
  } finally {
    await send('Emulation.setTouchEmulationEnabled', { enabled: false })
  }
}

async function verifyGraphTools(kind) {
  await click('.graph-tools input')
  const branches = () => run(() => [...document.querySelectorAll('[data-field-branch]')].map(path => path.getAttribute('d')))
  const locked = await branches()
  await set('#ef-distance', '15')
  assert.deepEqual(await branches(), locked)
  assert.ok(await run(() => document.querySelector('.graph-status').textContent.includes('clipped')))
  await set('#ef-charge', '100')
  await click('.graph-tools button')
  assert.equal(await run(() => document.querySelector('.graph-tools input').checked), false)
  assert.ok(await run(() => document.querySelector('.graph-status').textContent.includes('automatically')))
  assert.notDeepEqual(await branches(), locked)
  await verifyReadouts(kind, 100, 2, 15)
}

async function verifyViewSettings(mode) {
  await run(() => { document.querySelector('.controls details').open = true })
  for (let index = 0; index < 4; index++) await click(`.controls .check:nth-of-type(${index + 1}) input`)
  const values = await run(() => [...document.querySelectorAll('.controls .check input')].map(input => input.checked))
  assert.deepEqual(values, [false, false, false, true])
  const selected = await read('#ef-model')
  await set('#ef-model', selected === 'slab' ? 'solid-sphere' : 'slab')
  assert.deepEqual(await run(() => [...document.querySelectorAll('.controls .check input')].map(input => input.checked)), values)
  await set('#ef-model', selected)
  const before = await run(() => [...document.querySelectorAll('.metric-value')].map(element => element.textContent))
  if (mode === 'webgl') {
    const transforms = () => run(() => [...document.querySelectorAll('.ef-radius-label')].map(element => element.style.transform))
    const original = await transforms()
    await key('.ef-scene canvas', 'ArrowRight')
    assert.notDeepEqual(await transforms(), original)
    const rotated = await transforms()
    await key('.ef-scene canvas', '+')
    assert.notDeepEqual(await transforms(), rotated)
  } else {
    assert.equal(await run(() => document.querySelectorAll('.ef-fallback-arrows,.ef-fallback-signs,.ef-fallback-gaussian').length), 0)
  }
  await click('.controls .actions button:last-child')
  assert.deepEqual(await run(() => [...document.querySelectorAll('.metric-value')].map(element => element.textContent)), before)
  assert.deepEqual(await run(() => [...document.querySelectorAll('.controls .check input')].map(input => input.checked)), values)
  await reset()
  assert.deepEqual(await run(() => [...document.querySelectorAll('.controls .check input')].map(input => input.checked)), [true, true, true, false])
  assert.equal(await run(() => document.querySelector('.graph-tools input').checked), false)
}

/** Instrument only this fresh verification tab. Browser contexts, scene resize
 * observers and canvas listeners are checked after real route unmounts.
 */
function instrumentLifetime() {
  window.__efLifetime = { contexts: [], observers: [], canvases: [] }
  const originalContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...args) {
    const context = originalContext.call(this, type, ...args)
    if (/webgl/i.test(type) && context && !window.__efLifetime.contexts.includes(context)) window.__efLifetime.contexts.push(context)
    return context
  }
  const OriginalObserver = ResizeObserver
  window.ResizeObserver = class extends OriginalObserver {
    observe(target, options) {
      if (target.matches('.ef-scene')) {
        this.sceneActive = true
        window.__efLifetime.observers.push(this)
      }
      return super.observe(target, options)
    }
    disconnect() { this.sceneActive = false; return super.disconnect() }
  }
  const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener
  const tracked = new Set(['keydown', 'webglcontextlost', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel'])
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (this instanceof HTMLCanvasElement && tracked.has(type)) {
      if (!this.__efListeners) { this.__efListeners = new Map(); window.__efLifetime.canvases.push(this) }
      if (!this.__efListeners.has(type)) this.__efListeners.set(type, new Set())
      this.__efListeners.get(type).add(listener)
    }
    return add.call(this, type, listener, options)
  }
  EventTarget.prototype.removeEventListener = function (type, listener, options) {
    this.__efListeners?.get(type)?.delete(listener)
    return remove.call(this, type, listener, options)
  }
}

async function verifyNavigation() {
  for (let cycle = 0; cycle < 3; cycle++) {
    await reset()
    await set('#ef-model', 'solid-cylinder')
    await set('#ef-charge', '-3')
    await click('a[aria-label="Home"]')
    await waitFor('a[href="/physics"]')
    await settle()
    const cleanup = await run(() => ({
      sceneNodes: document.querySelectorAll('.ef-scene canvas,.ef-scene-labels,.ef-scene-label').length,
      activeObservers: window.__efLifetime.observers.filter(observer => observer.sceneActive).length,
      canvasListeners: window.__efLifetime.canvases.reduce((sum, canvas) => sum + [...canvas.__efListeners.values()].reduce((count, listeners) => count + listeners.size, 0), 0),
      lost: window.__efLifetime.contexts.every(context => context.isContextLost()),
    }))
    assert.deepEqual(cleanup, { sceneNodes: 0, activeObservers: 0, canvasListeners: 0, lost: true })
    await click('a[href="/physics"]')
    await waitFor('a[href="/physics/electric-field"]')
    await click('a[href="/physics/electric-field"]')
    await waitFor('.ef-scene canvas')
    assert.equal(await read('#ef-model'), 'solid-sphere')
    assert.equal(await read('#ef-charge'), '1')
    report.navigation.push({ cycle, cleanup, freshDefaults: true })
  }
}

async function verifyResilience() {
  for (const kind of kinds) {
    await navigate('webgl')
    await set('#ef-model', kind); await set('#ef-charge', '-2'); await set('#ef-distance', '0.5')
    const before = await verifyReadouts(kind, -2, 1, 0.5)
    await run(() => document.querySelector('.ef-scene canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
    await waitFor('.ef-fallback')
    assert.deepEqual(await verifyReadouts(kind, -2, 1, 0.5), before)
    assert.equal(await run(() => document.querySelectorAll('.ef-scene canvas,.ef-scene-labels').length), 0)
    assert.equal(await run(() => window.__efLifetime.observers.filter(observer => observer.sceneActive).length), 0)
    await set('#ef-size', '0.1'); await set('#ef-distance', '15')
    await verifyReadouts(kind, -2, 0.1, 15)
    report.resilience.push({ kind, contextLoss: true, retainedValues: true, fallbackLive: true })
  }
  const injection = await send('Page.addScriptToEvaluateOnNewDocument', { source: `for (const name of ['drawArrays','drawElements']) WebGL2RenderingContext.prototype[name] = function() { throw new Error('Verification renderer failure') }` })
  try {
    await navigate('fallback')
    await set('#ef-charge', '-3')
    await verifyReadouts('solid-sphere', -3, 1, 1.5)
    assert.equal(await run(() => document.querySelectorAll('.ef-scene canvas,.ef-scene-labels').length), 0)
    report.resilience.push({ rendererException: true, fallbackLive: true })
  } finally {
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: injection.identifier }).catch(error => {
      report.cleanupErrors ??= []
      report.cleanupErrors.push(error.stack)
    })
  }
}

try {
  report.geometry = await inFreshTab('webgl', () => run(async () => (await import('/scripts/electric-field/geometry.mjs')).verifyGeometry()))
  for (const mode of ['webgl', 'fallback']) {
    for (const width of [1440, 900, 390, 320]) await inFreshTab(mode, () => verifyInteractions(mode, width))
  }
  await inFreshTab('webgl', verifyNavigation)
  await inFreshTab('webgl', verifyResilience)
  assert.equal(report.exceptions.length, 0, JSON.stringify(report.exceptions))
  assert.equal(report.cleanupErrors?.length ?? 0, 0, JSON.stringify(report.cleanupErrors))
  report.passed = true
} catch (error) {
  report.passed = false
  report.failure = error.stack
  throw error
} finally {
  report.finished = new Date().toISOString()
  await writeFile(values.report, `${JSON.stringify(report, null, 2)}\n`)
  console.log(`Verification report: ${values.report}`)
}
