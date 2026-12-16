import { calculate, shellBoundaryLimits, type Distribution } from './physics'
import { sizeOf } from './exploration'

export type GraphAxes = { distance: number; field: number }
export type GraphPoint = { distance: number; field: number }

/** Four significant figures, with scientific notation for very small/large values. */
export function formatNumber(value: number, signed = false): string {
  if (value === 0) return '0'
  const magnitude = Math.abs(value)
  const formatted = magnitude < 0.001 || magnitude >= 10000
    ? magnitude.toExponential(3)
    : magnitude.toPrecision(4)
  return `${value < 0 ? '−' : signed ? '+' : ''}${formatted}`
}

export function peakField(model: Distribution): number {
  return model.kind === 'spherical-shell'
    ? shellBoundaryLimits(model).outside.fieldMagnitude
    : calculate(model, sizeOf(model)).fieldMagnitude
}

export function automaticAxes(model: Distribution, distance: number): GraphAxes {
  const peak = peakField(model)
  return {
    distance: Math.min(15, Math.max(3, sizeOf(model) * 2, distance * 1.2)),
    // Leave headroom without overflowing for a large, valid finite charge.
    field: peak === 0 ? 1 : Math.min(Number.MAX_VALUE, peak / 0.9),
  }
}

/** Sample each physical branch separately and include the exact continuous peak.
 * Shell endpoints are one-sided limits, drawn as open circles by the view.
 */
export function graphBranches(model: Distribution, axes: GraphAxes): GraphPoint[][] {
  const boundary = sizeOf(model)
  const sample = (start: number, end: number, at: (distance: number) => number) =>
    Array.from({ length: 161 }, (_, index) => {
      const distance = index === 160 ? end : start + (end - start) * index / 160
      return { distance, field: at(distance) }
    })
  const field = (distance: number) => calculate(model, distance).fieldMagnitude
  if (model.kind === 'spherical-shell') {
    const limits = shellBoundaryLimits(model)
    const inside = sample(0, Math.min(boundary, axes.distance), () => 0)
    if (boundary >= axes.distance) return [inside]
    return [inside, sample(boundary, axes.distance,
      distance => distance === boundary ? limits.outside.fieldMagnitude : field(distance))]
  }
  return boundary < axes.distance
    ? [sample(0, boundary, field).concat(sample(boundary, axes.distance, field).slice(1))]
    : [sample(0, axes.distance, field)]
}

export function graphSelection(fraction: number, axes: GraphAxes): number {
  return Math.round(Math.max(0, Math.min(15, fraction * axes.distance)) * 100) / 100
}

/** Shared distance keys for the graph and native range. Skip an undefined shell
 * boundary in the requested direction so repeated arrow presses cannot get stuck.
 * Text and pointer input still use the normal boundary validation.
 */
export function keyboardDistance(model: Distribution, distance: number, key: string): number | null {
  const steps: Record<string, number> = { ArrowRight: 0.01, ArrowUp: 0.01, ArrowLeft: -0.01, ArrowDown: -0.01, PageUp: 0.1, PageDown: -0.1 }
  if (!(key in steps) && key !== 'Home' && key !== 'End') return null
  const next = key === 'Home' ? 0 : key === 'End' ? 15
    : Math.round(Math.max(0, Math.min(15, distance + steps[key])) * 100) / 100
  return model.kind === 'spherical-shell' && next === model.radius
    ? Math.round((next + Math.sign(steps[key]) * 0.01) * 100) / 100 : next
}
