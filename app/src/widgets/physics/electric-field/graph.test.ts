import { describe, expect, it } from 'vitest'
import { automaticAxes, formatNumber, graphBranches, graphSelection, keyboardDistance, peakField } from './graph'
import { calculate, defaultDistribution, shellBoundaryLimits, type DistributionKind } from './physics'
import { createExploration, explorationReducer } from './exploration'

const kinds: DistributionKind[] = ['solid-sphere', 'spherical-shell', 'solid-cylinder', 'slab']

describe('live graph data', () => {
  it.each(kinds)('%s includes the peak and agrees with analytic observations', kind => {
    const model = defaultDistribution(kind)
    const axes = automaticAxes(model, 1.5)
    expect(axes.distance).toBe(3)
    expect(axes.field).toBeGreaterThan(peakField(model))
    const branches = graphBranches(model, axes)
    expect(Math.max(...branches.flat().map(point => point.field))).toBeCloseTo(peakField(model), 10)
    for (const point of branches.flat()) {
      if (kind === 'spherical-shell' && point.distance === 1) continue
      expect(point.field).toBe(calculate(model, point.distance).fieldMagnitude)
    }
  })

  it('keeps shell limits in separate branches', () => {
    const model = defaultDistribution('spherical-shell')
    if (model.kind !== 'spherical-shell') throw new Error('Expected shell')
    const [inside, outside] = graphBranches(model, automaticAxes(model, 1.5))
    expect(inside.at(-1)).toEqual({ distance: 1, field: 0 })
    expect(outside[0]).toEqual({ distance: 1, field: shellBoundaryLimits(model).outside.fieldMagnitude })
    expect(inside.every(point => point.field === 0)).toBe(true)
    expect(outside.every(point => point.distance >= 1)).toBe(true)
    expect(graphBranches(model, { distance: 0.5, field: 1 })).toHaveLength(1)
  })

  it.each(kinds)('%s has finite axes and a flat curve when neutral', kind => {
    const model = { ...defaultDistribution(kind), charge: { mode: 'charge' as const, value: 0 } }
    const axes = automaticAxes(model, 0)
    expect(axes.field).toBe(1)
    expect(graphBranches(model, axes).flat().every(point => point.field === 0)).toBe(true)
  })

  it('fits distant observations and large objects within the control range', () => {
    const model = { ...defaultDistribution('solid-sphere'), radius: 5 }
    expect(automaticAxes(model, 1).distance).toBe(10)
    expect(automaticAxes(model, 15).distance).toBe(15)
  })

  it('keeps samples within locked horizontal axes', () => {
    const axes = { distance: 0.5, field: 1 }
    for (const kind of kinds) {
      expect(graphBranches(defaultDistribution(kind), axes).flat().every(point => point.distance >= 0 && point.distance <= 0.5)).toBe(true)
    }
    expect(axes).toEqual({ distance: 0.5, field: 1 })
  })

  it('keeps huge finite field axes finite', () => {
    const model = { ...defaultDistribution('solid-sphere'), charge: { mode: 'charge' as const, value: 1e297 } }
    expect(Number.isFinite(automaticAxes(model, 1.5).field)).toBe(true)
  })

  it('clamps/rounds selection and rejects exact shell boundaries through shared validation', () => {
    const axes = { distance: 3, field: 10 }
    expect(graphSelection(-1, axes)).toBe(0)
    expect(graphSelection(0.4111, axes)).toBe(1.23)
    expect(graphSelection(10, axes)).toBe(15)
    let state = explorationReducer(createExploration(), { type: 'select', kind: 'spherical-shell' })
    state = explorationReducer(state, { type: 'slide', parameter: 'distance', value: graphSelection(1 / 3, axes) })
    expect(state.models['spherical-shell'].distance).toBe(1.5)
    expect(state.models['spherical-shell'].errors.distance).toContain('discontinuous')
  })
})

describe('result formatting', () => {
  it('uses explicit signs, stable precision, and readable extremes', () => {
    expect(formatNumber(3.994467463)).toBe('3.994')
    expect(formatNumber(1, true)).toBe('+1.000')
    expect(formatNumber(-112.94, true)).toBe('−112.9')
    expect(formatNumber(-0, true)).toBe('0')
    expect(formatNumber(1e-15, true)).toBe('+1.000e-15')
    expect(formatNumber(1e200)).toBe('1.000e+200')
  })
})


describe('accessible distance keys', () => {
  it.each(kinds)('%s supports precise steps, page steps, limits, and unrelated keys', kind => {
    const model = defaultDistribution(kind)
    expect(keyboardDistance(model, 1.5, 'ArrowRight')).toBe(1.51)
    expect(keyboardDistance(model, 1.5, 'ArrowDown')).toBe(1.49)
    expect(keyboardDistance(model, 1.5, 'PageUp')).toBe(1.6)
    expect(keyboardDistance(model, 1.5, 'PageDown')).toBe(1.4)
    expect(keyboardDistance(model, 1.5, 'Home')).toBe(0)
    expect(keyboardDistance(model, 1.5, 'End')).toBe(15)
    expect(keyboardDistance(model, 0, 'ArrowLeft')).toBe(0)
    expect(keyboardDistance(model, 15, 'ArrowUp')).toBe(15)
    expect(keyboardDistance(model, 1.5, 'Tab')).toBeNull()
  })

  it('crosses the undefined shell boundary in either direction without changing manual validation', () => {
    const model = defaultDistribution('spherical-shell')
    for (const [distance, key, expected] of [[0.99, 'ArrowRight', 1.01], [1.01, 'ArrowLeft', 0.99], [0.9, 'PageUp', 1.01], [1.1, 'PageDown', 0.99]] as const) {
      const next = keyboardDistance(model, distance, key)!
      expect(next).toBe(expected)
      expect(() => calculate(model, next)).not.toThrow()
    }
    expect(keyboardDistance(defaultDistribution('solid-sphere'), 0.99, 'ArrowRight')).toBe(1)
    expect(() => calculate(model, 1)).toThrow()
  })
})
