export type Motion = { x0: number; v0: number; a: number }
export const EPS = 1e-9
export const position = ({ x0, v0, a }: Motion, t: number) => x0 + v0 * t + 0.5 * a * t * t
export const velocity = ({ v0, a }: Motion, t: number) => v0 + a * t
export const displacement = (motion: Motion, t: number) => motion.v0 * t + 0.5 * motion.a * t * t
export function turnaround(motion: Motion): number | null {
  if (Math.abs(motion.a) < EPS) return null
  const time = -motion.v0 / motion.a
  return time > EPS ? time : null
}
export function distance(motion: Motion, t: number): number {
  const turn = turnaround(motion)
  if (turn === null || turn >= t) return Math.abs(displacement(motion, t))
  const atTurn = position(motion, turn)
  return Math.abs(atTurn - motion.x0) + Math.abs(position(motion, t) - atTurn)
}
export function zeroCrossings({ x0, v0, a }: Motion): number[] | 'always' {
  if (Math.abs(a) < EPS) {
    if (Math.abs(v0) < EPS) return Math.abs(x0) < EPS ? 'always' : []
    const t = -x0 / v0
    return t >= -EPS ? [Math.max(0, t)] : []
  }
  const discriminant = v0 * v0 - 2 * a * x0
  if (discriminant < -EPS) return []
  const root = Math.sqrt(Math.max(0, discriminant))
  // Stable quadratic roots avoid subtracting nearly equal numbers.
  const q = -0.5 * (v0 + (v0 >= 0 ? root : -root))
  const candidates = Math.abs(q) < EPS ? [-v0 / a] : [q / (0.5 * a), x0 / q]
  return candidates.filter(t => t >= -EPS).map(t => Math.max(0, t)).sort((a, b) => a - b)
    .filter((t, i, all) => i === 0 || Math.abs(t - all[i - 1]) > EPS)
}
export function motionDescription(motion: Motion, t: number): string {
  const v = velocity(motion, t)
  if (Math.abs(v) < EPS) return Math.abs(motion.a) < EPS ? 'At rest' : 'Instantaneously at rest'
  if (Math.abs(motion.a) < EPS) return 'Constant speed'
  return v * motion.a > 0 ? 'Speeding up' : 'Slowing down'
}
export function format(value: number, digits = 2) {
  const rounded = Number(value.toFixed(digits))
  return (Object.is(rounded, -0) ? 0 : rounded).toLocaleString('en-US', { maximumFractionDigits: digits, useGrouping: false }).replace('-', '−')
}
export const VARIABLES = ['v0', 'v', 'a', 't', 'dx'] as const
export type Variable = typeof VARIABLES[number]
export const VARIABLE_LABELS: Record<Variable, string> = { v0: 'v₀', v: 'v', a: 'a', t: 't', dx: 'Δx' }
export const EQUATIONS: { tex: string; omitted: Variable; variables: Variable[] }[] = [
  { tex: 'v = v_0 + at', omitted: 'dx', variables: ['v', 'v0', 'a', 't'] },
  { tex: '\\Delta x = v_0t + \\tfrac12 at^2', omitted: 'v', variables: ['dx', 'v0', 't', 'a'] },
  { tex: 'v^2 = v_0^2 + 2a\\Delta x', omitted: 't', variables: ['v', 'v0', 'a', 'dx'] },
  { tex: '\\Delta x = \\tfrac12(v_0 + v)t', omitted: 'a', variables: ['dx', 'v0', 'v', 't'] },
]
export function matchingEquation(known: Variable[], unknown: Variable): number {
  if (known.length !== 3 || known.includes(unknown)) return -1
  return EQUATIONS.findIndex(eq => eq.variables.includes(unknown) && known.every(v => eq.variables.includes(v)))
}
