import { describe, expect, it } from 'vitest'
import { createExploration, explorationReducer, sizeOf, type Exploration, type Parameter } from './exploration'
import { calculate, VACUUM_PERMITTIVITY, type DistributionKind } from './physics'
import { automaticAxes, graphBranches, keyboardDistance } from './graph'
import { fieldSamples } from './fieldSamples'

const kinds: DistributionKind[] = ['solid-sphere', 'spherical-shell', 'solid-cylinder', 'slab']
const edit = (state: Exploration, parameter: Parameter, text: string) =>
  explorationReducer(state, { type: 'edit', parameter, text })

/** Exercise module boundaries against an independent Gauss-law calculation.
 * Relative comparisons prevent tiny SI charges from incorrectly passing as zero.
 */
function verifyConsumers(state: Exploration) {
  const { model, distance } = state.models[state.selected]
  const size = sizeOf(model)
  const q = model.charge.value
  const fraction = Math.min(distance / size, 1)
  const power = model.kind === 'solid-sphere' ? 3 : model.kind === 'slab' ? 1 : 2
  const enclosed = model.kind === 'spherical-shell' ? distance < size ? 0 : q : q * fraction ** power
  const area = model.kind === 'slab' ? 2 : model.kind === 'solid-cylinder'
    ? 2 * Math.PI * distance : 4 * Math.PI * distance ** 2
  const field = distance === 0 ? 0 : enclosed / (VACUUM_PERMITTIVITY * area)
  const result = calculate(model, distance)
  const close = (actual: number, expected: number) => expected === 0
    ? expect(actual).toBe(0) : expect(actual / expected).toBeCloseTo(1, 11)
  close(result.signedField, field)
  close(result.enclosedCharge, enclosed)
  close(result.flux, enclosed / VACUUM_PERMITTIVITY)
  const axes = automaticAxes(model, distance)
  expect(axes.distance).toBeGreaterThanOrEqual(distance)
  const branches = graphBranches(model, axes)
  for (const sample of fieldSamples(model, distance)) {
    close(sample.magnitude, calculate(model, sample.distance).fieldMagnitude)
    expect(sample.sign).toBe(Math.sign(q))
  }
  if (field !== 0) expect(fieldSamples(model, distance).some(sample => sample.distance === distance)).toBe(true)
  // The graph is sampled separately; verify its physical endpoints and peak.
  for (const point of branches.flat()) {
    if (model.kind === 'spherical-shell' && point.distance === size) continue
    close(point.field, calculate(model, point.distance).fieldMagnitude)
  }
  return { result, branches, samples: fieldSamples(model, distance) }
}

describe.each(kinds)('%s integrated exploration', kind => {
  it('keeps physics, graph, and field samples synchronized through precision, resizing, and polarity edits', () => {
    let state = explorationReducer(createExploration(), { type: 'select', kind })
    state = edit(edit(edit(state, 'charge', '-2.3456789'), 'size', '1.23456789'), 'distance', '0.3456789')
    verifyConsumers(state)
    const before = state.models[kind].model.charge.value
    state = edit(state, 'size', '2.5')
    expect(state.models[kind].model.charge.value).toBe(before)
    verifyConsumers(state)
    for (const distance of ['0', '2.4999999', '2.5000001', '15']) {
      state = edit(state, 'distance', distance)
      const negative = verifyConsumers(state)
      state = edit(state, 'charge', '2.3456789')
      const positive = verifyConsumers(state)
      expect(positive.result.fieldMagnitude).toBe(negative.result.fieldMagnitude)
      state = edit(state, 'charge', '0')
      const neutral = verifyConsumers(state)
      expect(neutral.samples).toEqual([])
      expect(neutral.branches.flat().every(point => point.field === 0)).toBe(true)
      state = edit(state, 'charge', '-2.3456789')
    }
  })

  it('retains every consumer through invalid drafts and restores independent model state', () => {
    let state = explorationReducer(createExploration(), { type: 'select', kind })
    state = edit(edit(state, 'charge', '3.14159265'), 'distance', '0.456789')
    const valid = verifyConsumers(state)
    for (const [parameter, text] of [['charge', '1e309'], ['size', '0'], ['distance', '16']] as const) {
      state = edit(state, parameter, text)
      expect(verifyConsumers(state)).toEqual(valid)
      expect(state.models[kind].errors[parameter]).toBeTruthy()
    }
    const saved = state.models[kind]
    const other = kind === 'slab' ? 'solid-sphere' : 'slab'
    state = explorationReducer(state, { type: 'select', kind: other })
    state = edit(state, 'charge', '-8')
    state = explorationReducer(state, { type: 'select', kind })
    expect(state.models[kind]).toEqual(saved)
    expect(verifyConsumers(state)).toEqual(valid)
    state = explorationReducer(state, { type: 'reset' })
    expect(state).toEqual(createExploration())
    verifyConsumers(state)
  })
})

it('crosses the shell jump using keyboard actions while typed boundary edits retain the last valid output', () => {
  let state = explorationReducer(createExploration(), { type: 'select', kind: 'spherical-shell' })
  state = edit(state, 'distance', '0.99')
  expect(verifyConsumers(state).result.fieldMagnitude).toBe(0)
  const model = state.models['spherical-shell'].model
  const distance = keyboardDistance(model, 0.99, 'ArrowRight')!
  state = explorationReducer(state, { type: 'slide', parameter: 'distance', value: distance })
  const outside = verifyConsumers(state)
  expect(outside.result.fieldMagnitude).toBeGreaterThan(0)
  state = edit(state, 'distance', '1')
  expect(state.models['spherical-shell'].errors.distance).toContain('discontinuous')
  expect(verifyConsumers(state)).toEqual(outside)
})
