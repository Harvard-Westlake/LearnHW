import { describe, expect, it } from 'vitest'
import { createExploration, explorationReducer, sizeOf, chargeSliderExtent, type Exploration, type ExplorationAction, type Parameter } from './exploration'
import { calculate, resolveCharge, type DistributionKind } from './physics'

const apply = (state: Exploration, ...actions: ExplorationAction[]) => actions.reduce(explorationReducer, state)
const edit = (parameter: Parameter, text: string): ExplorationAction => ({ type: 'edit', parameter, text })
const select = (kind: DistributionKind): ExplorationAction => ({ type: 'select', kind })
const active = (state: Exploration) => state.models[state.selected]

// Relative comparisons keep SI charges near 10⁻⁹ C from passing as zero.
function close(actual: number, expected: number) {
  if (expected === 0) expect(actual).toBe(0)
  else expect(actual / expected).toBeCloseTo(1, 12)
}

describe('validated exploration state', () => {
  it('initializes each model with independent planned defaults', () => {
    const state = createExploration()
    expect(state.selected).toBe('solid-sphere')
    for (const settings of Object.values(state.models)) {
      expect(sizeOf(settings.model)).toBe(1)
      expect(settings.distance).toBe(1.5)
      expect(settings.model.charge.value).toBe(1e-9)
      expect(settings.model.charge.mode).toBe('charge')
      expect(settings.errors).toEqual({})
    }
  })

  it('accepts decimals, larger finite charge, negative charge, zero, and centers', () => {
    let state = apply(createExploration(), edit('size', '.125'), edit('distance', '.02'), edit('charge', '-25.75'))
    expect(sizeOf(active(state).model)).toBe(.125)
    expect(active(state).distance).toBe(.02)
    close(active(state).model.charge.value, -25.75e-9)
    expect(calculate(active(state).model, .02).direction).toBe('radially-inward')
    state = apply(state, edit('charge', '0'), edit('distance', '0'))
    expect(calculate(active(state).model, 0).fieldMagnitude).toBe(0)
    state = apply(state, edit('charge', '1e100'))
    close(active(state).model.charge.value, 1e91)
  })

  it.each<DistributionKind>(['solid-sphere', 'spherical-shell', 'solid-cylinder', 'slab'])('keeps uniform charge Q fixed when resizing %s', kind => {
    let state = apply(createExploration(), select(kind), edit('charge', '-2.75'))
    const before = resolveCharge(active(state).model)
    const exteriorField = calculate(active(state).model, 15).signedField
    state = apply(state, edit('size', '2'))
    const after = resolveCharge(active(state).model)
    close(after.charge, before.charge)
    close(calculate(active(state).model, 3).enclosedCharge, -2.75e-9)
    close(calculate(active(state).model, 15).signedField, exteriorField)
    const measureFactor = kind === 'solid-sphere' ? 8 : kind === 'slab' ? 2 : 4
    close(after.density, before.density / measureFactor)
    expect(active(state).drafts.charge).toBe('-2.75')
    expect(active(state).model.charge.mode).toBe('charge')
  })

  it.each<Parameter>(['charge', 'size', 'distance'])('rounds slider edits for %s to hundredths without rounding manual edits', parameter => {
    let state = apply(createExploration(), { type: 'slide', parameter, value: 1.23456789 })
    expect(active(state).drafts[parameter]).toBe('1.23')
    state = apply(state, edit(parameter, '1.23456789'))
    expect(active(state).drafts[parameter]).toBe('1.23456789')
    const settings = active(state)
    const value = parameter === 'charge' ? settings.model.charge.value / 1e-9
      : parameter === 'size' ? sizeOf(settings.model) : settings.distance
    close(value, 1.23456789)
  })

  it('expands charge slider bounds outward on the hundredth grid', () => {
    expect(chargeSliderExtent(1)).toBe(10)
    expect(chargeSliderExtent(-25.755)).toBe(25.76)
    expect(chargeSliderExtent(25.75)).toBe(25.75)
    expect(chargeSliderExtent(1e308)).toBe(1e308)
  })

  it('restores charge settings, observation, and unfinished drafts across models', () => {
    const state = apply(createExploration(), edit('charge', '7'), select('slab'),
      edit('size', '2.3'), edit('distance', '4.7'), edit('charge', '-'), select('solid-sphere'))
    expect(active(state).drafts.charge).toBe('7')
    const restored = active(apply(state, select('slab')))
    expect(restored.model.charge.mode).toBe('charge')
    expect(sizeOf(restored.model)).toBe(2.3)
    expect(restored.distance).toBe(4.7)
    expect(restored.drafts.charge).toBe('-')
    expect(restored.errors.charge).toBeTruthy()
  })

  it.each(['', '-', '.', '1e', '1e-', 'NaN', 'Infinity', '1e309', '0x10', '1,2'])('retains last valid state for invalid/unfinished charge %j', text => {
    const state = apply(createExploration(), edit('charge', text))
    expect(active(state).model).toEqual(active(createExploration()).model)
    expect(active(state).drafts.charge).toBe(text)
    expect(active(state).errors.charge).toBeTruthy()
  })

  it.each<[Parameter, string]>([['size', '.09'], ['size', '5.01'], ['distance', '-.01'], ['distance', '15.01']])('rejects out-of-range %s %s', (parameter, text) => {
    const state = apply(createExploration(), edit(parameter, text))
    expect(active(state).model).toEqual(active(createExploration()).model)
    expect(active(state).distance).toBe(1.5)
    expect(active(state).errors[parameter]).toBeTruthy()
  })

  it('accepts endpoints and clears errors after correction', () => {
    let state = apply(createExploration(), edit('size', '0'), edit('distance', '16'), edit('size', '.1'), edit('distance', '0'))
    expect(active(state).errors).toEqual({})
    state = apply(state, edit('size', '5'), edit('distance', '15'))
    expect(sizeOf(active(state).model)).toBe(5)
    expect(active(state).distance).toBe(15)
  })

  it('rejects shell-boundary distance and size edits, including neutral shells', () => {
    let state = apply(createExploration(), select('spherical-shell'), edit('distance', '1'))
    expect(active(state).distance).toBe(1.5)
    expect(active(state).errors.distance).toContain('discontinuous')
    state = apply(state, edit('size', '1.5'), edit('charge', '0'), edit('distance', '1'))
    expect(sizeOf(active(state).model)).toBe(1)
    expect(active(state).errors.size).toContain('discontinuous')
    expect(active(state).distance).toBe(1.5)
    state = apply(state, edit('distance', '1.000000001'))
    expect(active(state).errors.distance).toBeUndefined()
    expect(active(state).distance).toBe(1.000000001)
  })

  it('rejects calculation overflow even at zero observation and after resizing', () => {
    let state = apply(createExploration(), edit('charge', '1e308'))
    expect(active(state).errors.charge).toBeTruthy()
    close(active(state).model.charge.value, 1e-9)
    state = apply(createExploration(), edit('size', '5'), edit('distance', '0'), edit('charge', '1e306'))
    expect(active(state).errors.charge).toBeUndefined()
    state = apply(state, edit('size', '.1'))
    expect(active(state).errors.size).toBeTruthy()
    expect(sizeOf(active(state).model)).toBe(5)
  })

  it('resets all models, drafts, errors, and selection', () => {
    const state = apply(createExploration(), edit('charge', '-9'), select('slab'),
      edit('size', '4'), edit('distance', '12'), edit('charge', 'bad'), { type: 'reset' })
    expect(state).toEqual(createExploration())
  })
})
