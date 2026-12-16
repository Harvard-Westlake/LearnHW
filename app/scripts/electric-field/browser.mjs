/** Minimal Chrome DevTools client using Node's built-in fetch/WebSocket APIs.
 * Each run owns a fresh tab and closes it, leaving the user's other tabs alone.
 */
export async function connectBrowser(endpoint) {
  const response = await fetch(`${endpoint}/json/new?about:blank`, { method: 'PUT' })
  if (!response.ok) throw new Error(`Cannot create verification tab: ${response.status}`)
  const target = await response.json()
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })
  let sequence = 0
  const pending = new Map()
  const exceptions = []
  ws.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data)
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails)
    const request = pending.get(message.id)
    if (!request) return
    clearTimeout(request.timeout)
    pending.delete(message.id)
    if (message.error) request.reject(new Error(JSON.stringify(message.error)))
    else request.resolve(message.result)
  })
  ws.addEventListener('close', () => {
    for (const request of pending.values()) {
      clearTimeout(request.timeout)
      request.reject(new Error('Verification tab disconnected'))
    }
    pending.clear()
  })
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence
      const timeout = setTimeout(() => {
        pending.delete(id)
        reject(new Error(`Timed out: ${method}`))
      }, 20000)
      pending.set(id, { resolve, reject, timeout })
      ws.send(JSON.stringify({ id, method, params }))
    })
  }
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails))
    return result.result.value
  }
  const run = (fn, ...args) => evaluate(`(${fn.toString()})(...${JSON.stringify(args)})`)
  // Headless frame delivery can pause during emulated viewport changes. Drain
  // two frames when available, with a bounded event-loop wait as a fallback;
  // the caller still asserts the resulting state rather than trusting a delay.
  const settle = () => run(() => new Promise(resolve => {
    let first, second
    const done = () => {
      clearTimeout(timeout)
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
      resolve()
    }
    const timeout = setTimeout(done, 500)
    first = requestAnimationFrame(() => { second = requestAnimationFrame(done) })
  }))
  async function waitFor(selector) {
    const deadline = Date.now() + 15000
    while (Date.now() < deadline) {
      if (await run(selector => !!document.querySelector(selector), selector)) return
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    throw new Error(`Missing ${selector}`)
  }
  async function set(selector, value) {
    await run((selector, value) => {
      const element = document.querySelector(selector)
      if (!element) throw new Error(`Missing ${selector}`)
      const prototype = element.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(prototype, 'value').set.call(element, value)
      element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
    }, selector, value)
    await settle()
  }
  async function click(selector) {
    await run(selector => document.querySelector(selector).click(), selector)
    await settle()
  }
  async function key(selector, key) {
    await run(selector => document.querySelector(selector).focus(), selector)
    const keyCode = { ArrowRight: 39, ArrowLeft: 37, Home: 36, End: 35, ' ': 32 }[key]
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key, windowsVirtualKeyCode: keyCode })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, windowsVirtualKeyCode: keyCode })
    await settle()
  }
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Page.bringToFront')
  return {
    send, run, settle, waitFor, set, click, key, exceptions,
    async close() {
      ws.close()
      await fetch(`${endpoint}/json/close/${target.id}`)
    },
  }
}
