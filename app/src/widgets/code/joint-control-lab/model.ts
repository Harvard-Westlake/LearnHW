import { DEFAULT_ARM, DEFAULT_GAINS, openLoopTorque, pidTorque, type Gains } from './controllers'
import { DEGREES_PER_RADIAN, gravityCounterTorque, STEP_SECONDS, stepArm, type ArmParameters, type ArmState } from './physics'

export type Mode = 'pid' | 'open'
export type Settings = ArmParameters & Gains & { mode: Mode }
export const DEFAULT_SETTINGS: Settings = { ...DEFAULT_ARM, ...DEFAULT_GAINS, mode: 'pid' }
export const HISTORY_SECONDS = 12

const TARGETS = [45, -30, 20, 0].map(degrees => degrees / DEGREES_PER_RADIAN)
const DWELL_STEPS = 125
const TIMEOUT_STEPS = 4000
const ANGLE_TOLERANCE = 2 / DEGREES_PER_RADIAN
const VELOCITY_TOLERANCE = 5 / DEGREES_PER_RADIAN

export interface TargetResult {
  angle: number
  reached: boolean
}

export interface Simulation extends ArmState {
  step: number
  targetIndex: number
  targetStep: number
  pulseStep: number
  mode: Mode
  dwell: number
  accumulatedError: number
  lastResult: TargetResult | null
}

/** Start the arm at rest, pointed down, with the first target already selected. */
export function createSimulation(mode: Mode): Simulation {
  return {
    angle: 0,
    velocity: 0,
    step: 0,
    targetIndex: 0,
    targetStep: 0,
    pulseStep: 0,
    mode,
    dwell: 0,
    accumulatedError: 0,
    lastResult: null,
  }
}

/** Clear controller memory when switching modes while preserving the current move. */
export function switchMode(state: Simulation, mode: Mode): Simulation {
  return { ...state, mode, accumulatedError: 0, pulseStep: state.step }
}

/** Read motion and torques at the same simulated instant. */
export function readSample(state: Simulation, settings: Settings) {
  const target = TARGETS[state.targetIndex]
  const previousTarget = TARGETS.at(state.targetIndex - 1) ?? 0
  const error = target - state.angle
  const contributions = state.mode === 'pid'
    ? pidTorque(settings, error, state.accumulatedError, state.velocity)
    : { p: null, i: null, d: null, motor: openLoopTorque(target - previousTarget, (state.step - state.pulseStep) * STEP_SECONDS) }

  return {
    time: state.step * STEP_SECONDS,
    angle: state.angle * DEGREES_PER_RADIAN,
    velocity: state.velocity * DEGREES_PER_RADIAN,
    target: target * DEGREES_PER_RADIAN,
    mode: state.mode,
    ...contributions,
    gravity: gravityCounterTorque(settings, state.angle),
  }
}

export type Sample = ReturnType<typeof readSample>

/** Advance physics, then move to the next target after a steady arrival or timeout. */
export function stepSimulation(state: Simulation, settings: Settings): Simulation {
  const sample = readSample(state, settings)
  const arm = stepArm(state, settings, sample.motor)
  const target = TARGETS[state.targetIndex]
  const nearTarget = Math.abs(target - arm.angle) <= ANGLE_TOLERANCE
    && Math.abs(arm.velocity) <= VELOCITY_TOLERANCE
  const dwell = nearTarget ? state.dwell + 1 : 0
  const step = state.step + 1
  const next = { ...state, ...arm, step, dwell }

  if (dwell >= DWELL_STEPS || step - state.targetStep >= TIMEOUT_STEPS) {
    return {
      ...next,
      targetIndex: (state.targetIndex + 1) % TARGETS.length,
      targetStep: step,
      pulseStep: step,
      accumulatedError: 0,
      dwell: 0,
      lastResult: { angle: sample.target, reached: dwell >= DWELL_STEPS },
    }
  }

  if (state.mode === 'pid') next.accumulatedError += (target - state.angle) * STEP_SECONDS
  return next
}
