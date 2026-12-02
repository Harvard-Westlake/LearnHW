import { describe, expect, it } from 'vitest'
import { measure, positiveValue } from './model'

const resistors = [100, 200, 300].map((resistance, id) => ({ id, resistance }))

describe('circuit measurements', () => {
  it('obeys the loop rule in series', () => {
    const result = measure('series', resistors, 12)
    expect(result.resistance).toBe(600)
    expect(result.current).toBe(.02)
    expect(result.components.map(r => r.current)).toEqual([.02, .02, .02])
    expect(result.components.reduce((sum, r) => sum + r.voltage, 0)).toBeCloseTo(12)
  })
  it('obeys the junction rule in parallel', () => {
    const result = measure('parallel', resistors, 12)
    expect(result.resistance).toBeCloseTo(54.5454545)
    expect(result.components.map(r => r.voltage)).toEqual([12, 12, 12])
    expect(result.components.reduce((sum, r) => sum + r.current, 0)).toBeCloseTo(result.current)
  })
  it('adding resistance has opposite effects in the two modes', () => {
    for (const mode of ['series', 'parallel'] as const) {
      const before = measure(mode, resistors.slice(0, 1), 9).resistance
      const after = measure(mode, resistors.slice(0, 2), 9).resistance
      expect(after > before).toBe(mode === 'series')
    }
  })
  it('removing everything opens the circuit', () => {
    for (const mode of ['series', 'parallel'] as const) {
      expect(measure(mode, [], 9)).toEqual({ resistance: Infinity, current: 0, components: [] })
    }
  })
  it('a single resistor has the same measurements in either mode', () => {
    expect(measure('series', resistors.slice(0, 1), 9)).toEqual(measure('parallel', resistors.slice(0, 1), 9))
  })
  it('rejects invalid values without accepting partial numbers', () => {
    for (const raw of ['', ' ', '0', '-4', 'abc', '20ohms', 'Infinity', '1e400']) expect(positiveValue(raw)).toBeNull()
    expect(positiveValue(' 12.5 ')).toBe(12.5)
  })
})
