import { describe, expect, it } from 'vitest'
import {
  calculate, chargeToDensity, classifyBoundary, COULOMB_CONSTANT, defaultDistribution,
  densityToCharge, resolveCharge, shellBoundaryLimits, VACUUM_PERMITTIVITY,
  type Distribution, type DistributionKind,
} from './physics'

const kinds: DistributionKind[] = ['solid-sphere', 'spherical-shell', 'solid-cylinder', 'slab']
const epsilon = VACUUM_PERMITTIVITY

// Relative comparisons matter for SI charges around 10⁻⁹ C: an absolute
// decimal-place tolerance alone could let a wrong zero charge pass.
function close(actual: number, expected: number) {
  if (expected === 0) expect(actual).toBe(0)
  else expect(actual / expected).toBeCloseTo(1, 11)
}

function resize(model: Distribution, size: number): Distribution {
  return model.kind === 'slab' ? { ...model, halfThickness: size } : { ...model, radius: size }
}

function withChargeValue(model: Distribution, value: number): Distribution {
  if (model.kind === 'solid-sphere') return { ...model, charge: { mode: 'charge', value } }
  return { ...model, charge: { ...model.charge, value } }
}

describe('analytic electrostatics', () => {
  it('reproduces the approved +1 nC sphere example', () => {
    const model = defaultDistribution('solid-sphere')
    const outside = calculate(model, 1.5)
    close(resolveCharge(model).density, 3e-9 / (4 * Math.PI))
    expect(outside.fieldMagnitude).toBeCloseTo(3.994467463, 8)
    close(outside.enclosedCharge, 1e-9)
    expect(outside.flux).toBeCloseTo(112.9409067, 6)
    expect(outside.direction).toBe('radially-outward')
    close(calculate(model, 0.5).enclosedCharge, 1e-9 / 8)
    close(calculate(model, 0.5).signedField, COULOMB_CONSTANT * 1e-9 / 2)
    close(calculate(model, 3).signedField, outside.signedField / 4)
  })

  it('uses surface density and a zero interior field for the shell', () => {
    const model: Distribution = { kind: 'spherical-shell', radius: 2, charge: { mode: 'density', value: 1e-9 } }
    const charge = 16 * Math.PI * 1e-9
    close(resolveCharge(model).charge, charge)
    expect(calculate(model, 1).fieldMagnitude).toBe(0)
    expect(calculate(model, 1).enclosedCharge).toBe(0)
    close(calculate(model, 3).signedField, COULOMB_CONSTANT * charge / 9)
  })

  it('uses a 1 m cylinder and the linear/interior and inverse-distance/exterior fields', () => {
    const model: Distribution = { kind: 'solid-cylinder', radius: 2, charge: { mode: 'density', value: 1e-9 } }
    close(calculate(model, 0.5).signedField, 1e-9 * 0.5 / (2 * epsilon))
    close(calculate(model, 0.5).enclosedCharge, Math.PI * 0.25e-9)
    close(calculate(model, 3).signedField, 1e-9 * 4 / (6 * epsilon))
    close(calculate(model, 3).enclosedCharge, 4 * Math.PI * 1e-9)
    close(calculate(model, 6).signedField, calculate(model, 3).signedField / 2)
  })

  it('uses slab half-thickness, two 1 m² faces, and a constant exterior field', () => {
    const model: Distribution = { kind: 'slab', halfThickness: 2, charge: { mode: 'density', value: 1e-9 } }
    close(calculate(model, 0.5).signedField, 0.5e-9 / epsilon)
    close(calculate(model, 0.5).enclosedCharge, 1e-9)
    close(calculate(model, 3).signedField, 2e-9 / epsilon)
    close(calculate(model, 3).enclosedCharge, 4e-9)
    expect(calculate(model, 3).gaussianFluxArea).toBe(2)
    close(calculate(model, 6).signedField, calculate(model, 3).signedField)
  })
})

describe.each(kinds)('%s invariants', kind => {
  const model = resize(defaultDistribution(kind), 1.7)

  it('converts density and charge in both directions, including negative and zero inputs', () => {
    for (const density of [-3.2e-9, 0, 7.8e-9]) {
      close(chargeToDensity(model, densityToCharge(model, density)), density)
    }
    const { density, charge } = resolveCharge(model)
    close(densityToCharge(model, density), charge)
    close(chargeToDensity(model, charge), density)
  })

  it('satisfies Gauss’s law independently through E·A at multiple distances and polarities', () => {
    for (const value of [-2e-9, 0, 2e-9]) {
      const charged = withChargeValue(model, value)
      for (const distance of [0, 0.2, 1.69, 1.71, 3, 15]) {
        const result = calculate(charged, distance)
        close(result.signedField * result.gaussianFluxArea, result.enclosedCharge / epsilon)
        close(result.flux, result.enclosedCharge / epsilon)
        close(result.fieldMagnitude, Math.abs(result.signedField))
      }
    }
  })

  it('has zero field, enclosed charge, and flux at the center or midplane', () => {
    const center = calculate(model, 0)
    expect(center.region).toBe('center')
    expect(center.signedField).toBe(0)
    expect(center.direction).toBe('none')
    expect(center.enclosedCharge).toBe(0)
    expect(center.flux).toBe(0)
  })

  it('reverses field, enclosed charge and flux without changing magnitude', () => {
    const positive = calculate(model, 3)
    const negative = calculate(withChargeValue(model, -model.charge.value), 3)
    close(negative.fieldMagnitude, positive.fieldMagnitude)
    close(negative.signedField, -positive.signedField)
    close(negative.enclosedCharge, -positive.enclosedCharge)
    close(negative.flux, -positive.flux)
    expect(negative.direction).toBe(kind === 'slab' ? 'toward-midplane' : 'radially-inward')
    expect(positive.direction).toBe(kind === 'slab' ? 'away-from-midplane' : 'radially-outward')
  })

  it('classifies centers, interior, exact boundary, and exterior', () => {
    expect([0, 1, 1.7, 2].map(r => classifyBoundary(model, r)))
      .toEqual(['center', 'inside', 'boundary', 'outside'])
  })

  it('preserves the physical setup when converting to charge mode', () => {
    if (model.kind === 'solid-sphere') return
    const densityModel: Distribution = { ...model, charge: { mode: 'density', value: resolveCharge(model).density } }
    const converted: Distribution = { ...densityModel, charge: { mode: 'charge', value: resolveCharge(densityModel).charge } }
    for (const distance of [0.5, 3]) {
      const before = calculate(densityModel, distance)
      const after = calculate(converted, distance)
      close(after.signedField, before.signedField)
      close(after.enclosedCharge, before.enclosedCharge)
    }
  })

  it('rejects invalid geometry, distances, charges, and nonfinite calculations', () => {
    for (const value of [0, -1, NaN, Infinity]) expect(() => calculate(resize(model, value), 1)).toThrow(RangeError)
    for (const distance of [-1, NaN, Infinity]) expect(() => calculate(model, distance)).toThrow(RangeError)
    for (const value of [NaN, Infinity, -Infinity, Number.MAX_VALUE]) {
      expect(() => calculate(withChargeValue(model, value), 3)).toThrow(RangeError)
    }
    if (kind === 'slab') {
      // Its exterior field and pillbox face area stay finite at any finite distance.
      close(calculate(model, Number.MAX_VALUE).signedField, calculate(model, 3).signedField)
    } else {
      expect(() => calculate(model, Number.MAX_VALUE)).toThrow(RangeError)
    }
  })
})

describe('boundaries and resizing', () => {
  it.each(['solid-sphere', 'solid-cylinder', 'slab'] as const)('%s is continuous at its boundary', kind => {
    const model = defaultDistribution(kind)
    const boundary = calculate(model, 1)
    for (const distance of [1 - 1e-8, 1 + 1e-8]) {
      expect(calculate(model, distance).signedField / boundary.signedField).toBeCloseTo(1, 6)
      expect(calculate(model, distance).enclosedCharge / boundary.enclosedCharge).toBeCloseTo(1, 6)
    }
    expect(boundary.region).toBe('boundary')
  })

  it('exposes both shell limits and rejects exact-boundary observations even at zero charge', () => {
    for (const value of [-1e-9, 0, 1e-9]) {
      const model = { kind: 'spherical-shell', radius: 2, charge: { mode: 'density', value } } as const
      expect(() => calculate(model, 2)).toThrow(/discontinuous/)
      const limits = shellBoundaryLimits(model)
      expect(limits.inside.signedField).toBe(0)
      expect(limits.inside.enclosedCharge).toBe(0)
      close(limits.outside.signedField - limits.inside.signedField, value / epsilon)
      close(limits.outside.enclosedCharge, 16 * Math.PI * value)
      close(limits.outside.flux, limits.outside.signedField * limits.outside.gaussianFluxArea)
      expect(calculate(model, 2 - Number.EPSILON).region).toBe('inside')
      expect(calculate(model, 2 + 2 * Number.EPSILON).region).toBe('outside')
    }
  })

  it('keeps sphere Q fixed while density and surface field scale with radius', () => {
    const sphere = defaultDistribution('solid-sphere')
    const larger = resize(sphere, 2)
    close(resolveCharge(larger).charge, resolveCharge(sphere).charge)
    close(resolveCharge(larger).density, resolveCharge(sphere).density / 8)
    close(calculate(larger, 2).signedField, calculate(sphere, 1).signedField / 4)
    close(calculate(larger, 3).signedField, calculate(sphere, 3).signedField)
  })

  it.each(['spherical-shell', 'solid-cylinder', 'slab'] as const)('%s supports fixed-density and fixed-charge resizing', kind => {
    const model: Distribution = kind === 'slab'
      ? { kind, halfThickness: 1, charge: { mode: 'density', value: 1e-9 } }
      : { kind, radius: 1, charge: { mode: 'density', value: 1e-9 } }
    const factor = kind === 'slab' ? 2 : 4
    const expanded = resize(model, 2)
    close(resolveCharge(expanded).density, resolveCharge(model).density)
    close(resolveCharge(expanded).charge, resolveCharge(model).charge * factor)
    const chargeMode: Distribution = { ...model, charge: { mode: 'charge', value: resolveCharge(model).charge } }
    close(resolveCharge(resize(chargeMode, 2)).charge, resolveCharge(model).charge)
    close(resolveCharge(resize(chargeMode, 2)).density, resolveCharge(model).density / factor)
  })
})
