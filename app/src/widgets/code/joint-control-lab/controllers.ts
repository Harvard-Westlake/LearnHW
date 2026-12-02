import { DAMPING, rotationalInertia, type ArmParameters } from './physics'

export interface Gains {
  kp: number
  ki: number
  kd: number
}

export const DEFAULT_ARM: ArmParameters = { mass: 1, length: 0.6, gravity: 0 }
export const DEFAULT_GAINS: Gains = { kp: 5, ki: 0.1, kd: 1.3 }
const PULSE_SECONDS = 0.45
const BRAKING_RATIO = Math.exp(-DAMPING * PULSE_SECONDS / rotationalInertia(DEFAULT_ARM))

/** Calculate the PID contributions using velocity for D to avoid target-change spikes. */
export function pidTorque(gains: Gains, error: number, accumulatedError: number, velocity: number) {
  const p = gains.kp * error
  const i = gains.ki * accumulatedError
  const d = -gains.kd * velocity
  return { p, i, d, motor: p + i + d }
}

/** Play a preset push and brake calibrated for the default arm at zero gravity. */
export function openLoopTorque(plannedTravel: number, elapsed: number) {
  // The braking pulse cancels velocity after damping, and the total impulse sets travel.
  const drive = plannedTravel * DAMPING / (PULSE_SECONDS * (1 - BRAKING_RATIO))
  if (elapsed < PULSE_SECONDS) return drive
  if (elapsed < 2 * PULSE_SECONDS) return -drive * BRAKING_RATIO
  return 0
}
