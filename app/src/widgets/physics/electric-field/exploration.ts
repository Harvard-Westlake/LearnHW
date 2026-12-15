import {
  calculate, defaultDistribution, resolveCharge, shellBoundaryLimits,
  type Distribution, type DistributionKind,
} from './physics'

export const MODEL_LABELS: Record<DistributionKind, string> = {
  'solid-sphere': 'Solid sphere',
  'spherical-shell': 'Thin spherical shell',
  'solid-cylinder': 'Infinite solid cylinder',
  slab: 'Infinite slab',
}
export type Parameter = 'charge' | 'size' | 'distance'
export type ModelSettings = {
  model: Distribution
  distance: number
  drafts: Record<Parameter, string>
  errors: Partial<Record<Parameter, string>>
}
export type Exploration = {
  selected: DistributionKind
  models: Record<DistributionKind, ModelSettings>
}
export type ExplorationAction =
  | { type: 'select'; kind: DistributionKind }
  | { type: 'edit'; parameter: Parameter; text: string }
  | { type: 'slide'; parameter: Parameter; value: number }
  | { type: 'reset' }

export function sizeOf(model: Distribution): number {
  return model.kind === 'slab' ? model.halfThickness : model.radius
}

export function createExploration(): Exploration {
  const settings = (kind: DistributionKind): ModelSettings => ({
    model: defaultDistribution(kind), distance: 1.5,
    drafts: { charge: '1', size: '1', distance: '1.5' }, errors: {},
  })
  return {
    selected: 'solid-sphere',
    models: {
      'solid-sphere': settings('solid-sphere'), 'spherical-shell': settings('spherical-shell'),
      'solid-cylinder': settings('solid-cylinder'), slab: settings('slab'),
    },
  }
}

/** Round bounds outward so an expanded range stays on the 0.01 step grid.
 * Avoid overflowing when a very large, otherwise valid numeric input is used.
 */
export function chargeSliderExtent(displayedCharge: number): number {
  const extent = Math.max(10, Math.abs(displayedCharge))
  const hundredths = extent * 100
  return Number.isFinite(hundredths) ? Math.ceil(hundredths) / 100 : extent
}

function withCharge(model: Distribution, value: number): Distribution {
  if (model.kind === 'solid-sphere') return { ...model, charge: { mode: 'charge', value } }
  return { ...model, charge: { ...model.charge, value } }
}

/** Validate the observation and extrema needed by the future field graph.
 * A finite charge alone does not guarantee finite flux or boundary field.
 * Shell limits validate both branches without accepting a boundary observation.
 */
function validate(model: Distribution, distance: number) {
  resolveCharge(model)
  calculate(model, distance)
  calculate(model, 0)
  calculate(model, 15)
  if (model.kind === 'spherical-shell') shellBoundaryLimits(model)
  else calculate(model, sizeOf(model))
}

function edit(settings: ModelSettings, parameter: Parameter, text: string): ModelSettings {
  const next = { ...settings, drafts: { ...settings.drafts, [parameter]: text }, errors: { ...settings.errors } }
  try {
    // Number('') is zero; unfinished strings must never silently become a value.
    const decimal = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i
    const value = Number(text)
    if (!decimal.test(text.trim()) || !Number.isFinite(value)) throw new RangeError('Enter a finite number.')
    if (parameter === 'size' && (value < 0.1 || value > 5)) throw new RangeError('Size must be between 0.1 and 5 m.')
    if (parameter === 'distance' && (value < 0 || value > 15)) throw new RangeError('Distance must be between 0 and 15 m.')
    let model = settings.model
    const distance = parameter === 'distance' ? value : settings.distance
    if (parameter === 'charge') model = withCharge(model, value * 1e-9)
    if (parameter === 'size') model = model.kind === 'slab' ? { ...model, halfThickness: value } : { ...model, radius: value }
    validate(model, distance)
    next.model = model
    next.distance = distance
    delete next.errors[parameter]
  } catch (error) {
    next.errors[parameter] = `${error instanceof Error ? error.message : 'Invalid value.'} Keeping the last valid setup.`
  }
  return next
}

/** Drafts may be invalid; only validated model/distance pairs reach consumers. */
export function explorationReducer(state: Exploration, action: ExplorationAction): Exploration {
  if (action.type === 'reset') return createExploration()
  if (action.type === 'select') return { ...state, selected: action.kind }
  const settings = state.models[state.selected]
  let next = settings
  if (action.type === 'edit') next = edit(settings, action.parameter, action.text)
  if (action.type === 'slide') next = edit(settings, action.parameter, action.value.toFixed(2))
  return { ...state, models: { ...state.models, [state.selected]: next } }
}
