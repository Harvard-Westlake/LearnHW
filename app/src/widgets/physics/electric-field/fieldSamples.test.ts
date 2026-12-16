import { describe, expect, it } from 'vitest'
import { calculate, defaultDistribution, type DistributionKind } from './physics'
import { fieldSamples } from './fieldSamples'

const kinds: DistributionKind[] = ['solid-sphere', 'spherical-shell', 'solid-cylinder', 'slab']
describe('scene field sampling', () => {
  for (const kind of kinds) {
    it(`${kind}: samples analytic fields, preserves lengths on reversal, omits neutral arrows`, () => {
      const model = defaultDistribution(kind)
      const positive = fieldSamples(model, 1.5)
      expect(positive.some(sample => sample.distance === 1.5)).toBe(true)
      expect(positive.some(sample => sample.distance > 1)).toBe(true)
      expect(positive.some(sample => sample.distance < 1)).toBe(kind !== 'spherical-shell')
      for (const sample of positive) {
        expect(sample.magnitude).toBe(calculate(model, sample.distance).fieldMagnitude)
        expect(sample.length).toBeGreaterThan(0)
        expect(sample.length).toBeLessThanOrEqual(0.32)
      }
      const negative = fieldSamples({ ...model, charge: { mode: 'charge', value: -1e-9 } }, 1.5)
      expect(negative.map(sample => sample.length)).toEqual(positive.map(sample => sample.length))
      expect(negative.every(sample => sample.sign === -1)).toBe(true)
      expect(fieldSamples({ ...model, charge: { mode: 'charge', value: 0 } }, 1.5)).toEqual([])
    })
  }
  it('keeps other-distance arrows at the center and skips the undefined shell boundary', () => {
    expect(fieldSamples(defaultDistribution('solid-sphere'), 0).length).toBeGreaterThan(1)
    expect(fieldSamples(defaultDistribution('spherical-shell'), 1).every(sample => sample.distance > 1)).toBe(true)
  })
  it('shows constant exterior slab lengths and decreasing exterior sphere lengths', () => {
    const slab = fieldSamples(defaultDistribution('slab'), 1.5).filter(s => s.distance > 1)
    expect(new Set(slab.map(s => s.length)).size).toBe(1)
    const sphere = fieldSamples(defaultDistribution('solid-sphere'), 1.5).filter(s => s.distance > 1)
    expect(sphere[0].length).toBeGreaterThan(sphere[1].length)
    expect(sphere[1].length).toBeGreaterThan(sphere[2].length)
  })
})
