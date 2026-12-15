import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import LatinApp from './LatinApp'
import { exercises } from './corpus'
import { blank, emptyRound } from './model'

const passage = exercises[0]
let stored: Record<string, string>
beforeEach(() => {
  stored = {}
  vi.stubGlobal('localStorage', { getItem: (key: string) => stored[key] ?? null, setItem: (key: string, value: string) => { stored[key] = value } })
})
afterEach(() => vi.unstubAllGlobals())
function saved(hint: number, completed = false) {
  stored['learnhw-latin-v1'] = JSON.stringify({ [passage.id]: {
    round: { ...emptyRound(), hint, assisted: hint > 0, completed, attempts: completed ? 1 : 0, ...(completed ? { result: hint === 3 ? 'revealed' : 'unassisted' } : {}) },
    annotations: passage.lines.map(blank), checked: false, selection: completed ? passage.meter : '',
  } })
}
describe('practice rendering and restored progress', () => {
  it('starts with connected Latin and conceals identifying metadata and answers', () => {
    const html = renderToStaticMarkup(<LatinApp />)
    expect(html).toContain(passage.lines[0].text)
    expect(html).toContain('Scan it myself')
    expect(html).not.toContain('Virgil')
    expect(html).not.toContain('answer-mark')
    expect(html).not.toContain('Next passage')
  })
  it('first hint shows quantities without metrical divisions or source identity', () => {
    saved(1)
    const html = renderToStaticMarkup(<LatinApp />)
    expect(html).toContain('answer-mark')
    expect(html).not.toContain('answer-division')
    expect(html).not.toContain('Virgil')
    expect(html).not.toContain('Next passage')
  })
  it('second hint adds divisions while keeping the answer panel concealed', () => {
    saved(2)
    const html = renderToStaticMarkup(<LatinApp />)
    expect(html).toContain('answer-division')
    expect(html).not.toContain('THE PATTERN REVEALED')
    expect(html).not.toContain('Next passage')
  })
  it('final hint reveals the meter but does not enable advancing', () => {
    saved(3)
    const html = renderToStaticMarkup(<LatinApp />)
    expect(html).toContain('THE PATTERN REVEALED')
    expect(html).toContain('Virgil')
    expect(html).toContain('Select the answer to finish')
    expect(html).not.toContain('Next passage')
  })
  it('completed revealed answers offer next but award no point', () => {
    saved(3, true)
    const html = renderToStaticMarkup(<LatinApp />)
    expect(html).toContain('Revealed · no point')
    expect(html).toContain('Next passage')
    expect(html).toContain('0<small> / 1 completed')
  })
  it('recovers safely from malformed or incompatible saved data', () => {
    stored['learnhw-latin-v1'] = '{bad'
    expect(() => renderToStaticMarkup(<LatinApp />)).not.toThrow()
    stored['learnhw-latin-v1'] = JSON.stringify({ [passage.id]: { round: {}, annotations: [] } })
    expect(() => renderToStaticMarkup(<LatinApp />)).not.toThrow()
  })
})
