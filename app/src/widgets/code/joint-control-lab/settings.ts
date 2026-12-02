import { DEFAULT_SETTINGS, type Settings } from './model'

export const SETTINGS_KEY = 'learnhw.joint-control-lab.settings.v1'
type SliderKey = Exclude<keyof Settings, 'mode'>

export const sliders: { key: SliderKey; label: string; unit: string; min: number; max: number; step: number }[] = [
  { key: 'mass', label: 'Arm mass', unit: 'kg', min: 0.5, max: 3, step: 0.1 },
  { key: 'length', label: 'Arm length', unit: 'm', min: 0.4, max: 1.2, step: 0.05 },
  { key: 'gravity', label: 'Gravity', unit: 'm/s²', min: 0, max: 15, step: 0.01 },
  { key: 'kp', label: 'P gain', unit: '', min: 0, max: 24, step: 0.1 },
  { key: 'ki', label: 'I gain', unit: '', min: 0, max: 8, step: 0.1 },
  { key: 'kd', label: 'D gain', unit: '', min: 0, max: 6, step: 0.1 },
]

/** Recover each valid input independently and use defaults for missing or invalid fields. */
export function parseSettings(raw: string): Settings {
  const saved: unknown = JSON.parse(raw)
  const settings = { ...DEFAULT_SETTINGS }
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return settings
  const values = saved as Record<string, unknown>
  if (values.mode === 'open' || values.mode === 'pid') settings.mode = values.mode

  for (const { key, min, max, step } of sliders) {
    const value = values[key]
    if (typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max) {
      const ticks = Math.round((value - min) / step)
      settings[key] = Number((min + ticks * step).toFixed(2))
    }
  }
  return settings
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
