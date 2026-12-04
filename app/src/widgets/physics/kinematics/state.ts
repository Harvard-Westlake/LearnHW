import { VARIABLES, type Variable, type Motion } from './physics'

export const STORAGE_KEY = 'learnhw.kinematics.v1'
export type Toggles = { tangent: boolean; area: boolean; average: boolean; trail: boolean; arrows: boolean }
export type State = Motion & {
  t: number; speed: number; toggles: Toggles; tab: 'equations' | 'values'; preset: string;
  playing: boolean; known: Variable[]; unknown: Variable;
}
export const PRESETS = [
  { label: 'At rest', x0: 0, v0: 0, a: 0 },
  { label: 'Constant velocity', x0: -5, v0: 2, a: 0 },
  { label: 'Speeding up', x0: 0, v0: 1, a: 1 },
  { label: 'Braking to a stop', x0: 0, v0: 4, a: -1 },
  { label: 'Thrown upward', x0: 0, v0: 9.8, a: -9.8 },
  { label: 'Reverses direction', x0: 0, v0: -4, a: 2 },
]
export function defaults(): State {
  return {
    x0: 0, v0: 1, a: 1, t: 0, speed: 1,
    toggles: { tangent: true, area: true, average: false, trail: true, arrows: true },
    tab: 'equations', preset: 'Speeding up', playing: false,
    known: [], unknown: 'dx',
  }
}
function numeric(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
}
export function restore(value: unknown): State {
  const d = defaults()
  if (!value || typeof value !== 'object' || Array.isArray(value)) return d
  const s = value as Partial<State>
  const unknown = VARIABLES.includes(s.unknown as Variable) ? s.unknown! : 'dx'
  const toggles = { ...d.toggles }
  for (const key of Object.keys(toggles) as (keyof Toggles)[]) {
    if (typeof s.toggles?.[key] === 'boolean') toggles[key] = s.toggles[key]
  }
  return {
    ...d, x0: numeric(s.x0, d.x0, -10, 10), v0: numeric(s.v0, d.v0, -10, 10),
    a: numeric(s.a, d.a, -10, 10), t: numeric(s.t, d.t, 0, 10),
    speed: [0.5, 1, 2].includes(s.speed ?? 0) ? s.speed! : 1, toggles,
    tab: s.tab === 'values' ? 'values' : 'equations',
    preset: PRESETS.some(p => p.label === s.preset) ? s.preset! : 'Custom',
    known: Array.isArray(s.known) ? [...new Set(s.known.filter(v => VARIABLES.includes(v) && v !== unknown))].slice(0, 3) : [],
    unknown,
  }
}
export function loadState(): State {
  try { return restore(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')) } catch { return defaults() }
}
export function saveState(state: State): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, playing: false }))
    return true
  } catch { return false }
}
