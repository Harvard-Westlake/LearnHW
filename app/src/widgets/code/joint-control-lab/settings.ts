import { DEFAULT_SETTINGS, type Settings } from './model'

export const SETTINGS_KEY = 'learnhw.joint-control-lab.settings.v1'
type SliderKey = Exclude<keyof Settings, 'mode' | 'targetPattern' | 'targetDegrees'>

export const sliders: {
  key: SliderKey
  label: string
  unit: string
  min: number
  max: number
  step: number
  help?: { description: string; tip: string }
}[] = [
  { key: 'mass', label: 'Arm mass', unit: 'kg', min: 0.5, max: 3, step: 0.1 },
  { key: 'length', label: 'Arm length', unit: 'm', min: 0.4, max: 1.2, step: 0.05 },
  { key: 'gravity', label: 'Gravity', unit: 'm/s²', min: 0, max: 15, step: 0.01 },
  { key: 'kp', label: 'P gain', unit: '', min: 0, max: 24, step: 0.1,
    help: {
      description: 'P pushes harder when the angle error is larger.',
      tip: 'Try raising it a little if the arm is still moving toward the target when time runs out.',
    } },
  { key: 'ki', label: 'I gain', unit: '', min: 0, max: 8, step: 0.1,
    help: {
      description: 'I builds torque while an error persists.',
      tip: 'Try raising it a little if gravity makes the arm stop short and the error stays away from zero.',
    } },
  { key: 'kd', label: 'D gain', unit: '', min: 0, max: 6, step: 0.1,
    help: {
      description: 'D brakes the arm as it moves.',
      tip: 'Try raising it a little if the error keeps crossing zero as the arm swings past the target.',
    } },
]

/** Recover each valid input independently and use defaults for missing or invalid fields. */
export function parseSettings(raw: string): Settings {
  const saved: unknown = JSON.parse(raw)
  const settings = { ...DEFAULT_SETTINGS }
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return settings
  const values = saved as Record<string, unknown>
  if (values.targetPattern === 'set') settings.targetPattern = 'set'
  settings.targetDegrees = parseTargetDegrees(values.targetDegrees) ?? settings.targetDegrees

  for (const { key, min, max, step } of sliders) {
    const value = values[key]
    if (typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max) {
      const ticks = Math.round((value - min) / step)
      settings[key] = Number((min + ticks * step).toFixed(2))
    }
  }
  return settings
}

/** Accept a whole number of degrees within the target input's supported range. */
export function parseTargetDegrees(value: unknown) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 360) return null
  return value
}

/** Load saved inputs when a new run begins, with a fallback for unavailable storage. */
export function loadSettings(): Settings {
  try {
    return parseSettings(localStorage.getItem(SETTINGS_KEY) ?? '{}')
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

/** Save inputs locally while leaving the lab usable if the browser blocks storage. */
export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // The current run still uses the edited settings.
  }
}
