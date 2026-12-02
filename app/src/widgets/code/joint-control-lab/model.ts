import { DEFAULT_ARM, DEFAULT_GAINS, openLoopTorque, pidTorque, type Gains } from './controllers'
import { DEGREES_PER_RADIAN, gravityCounterTorque, STEP_SECONDS, stepArm, type ArmParameters, type ArmState } from './physics'

export type Mode = 'pid' | 'open'
export type TargetPattern = 'random' | 'set'
export type Settings = ArmParameters & Gains & { mode: Mode; targetPattern: TargetPattern; targetDegrees: number }
export const DEFAULT_SETTINGS: Settings = { ...DEFAULT_ARM, ...DEFAULT_GAINS, mode: 'pid', targetPattern: 'random', targetDegrees: 90 }

const DWELL_STEPS = 125
const PULSE_STEPS = 300
const TIMEOUT_STEPS = 4000
const ANGLE_TOLERANCE = 2 / DEGREES_PER_RADIAN
const VELOCITY_TOLERANCE = 5 / DEGREES_PER_RADIAN

export interface TargetResult {
  angle: number
  reached: boolean
  elapsed: number
}

export interface Simulation extends ArmState {
  step: number
  target: number
  plannedTravel: number
  targetStep: number
  previousTargetStep: number
  pulseStep: number
  arrivalStep: number | null
  targetPattern: TargetPattern
  returning: boolean
  mode: Mode
  dwell: number
  accumulatedError: number
  lastResult: TargetResult | null
}

/** Pick a direction and a move of 30–150° from the current position. */
function randomTravel(random: () => number) {
  const draw = random()
  const degrees = draw < 0.5 ? -(30 + draw * 240) : 30 + (draw - 0.5) * 240
  return degrees / DEGREES_PER_RADIAN
}

/** Express a circular position as a signed angle from straight up. */
function displayAngle(angle: number) {
  const degrees = angle * DEGREES_PER_RADIAN
  return degrees >= -180 && degrees < 180 ? degrees : (((degrees + 180) % 360 + 360) % 360) - 180
}

/** Preserve complete turns on set sweeps and wrap random positions around the dial. */
function sampleAngle(angle: number, pattern: TargetPattern) {
  return pattern === 'set' ? angle * DEGREES_PER_RADIAN : displayAngle(angle)
}

/** Start the arm at rest, pointed up, with the first target already selected. */
export function createSimulation(
  mode: Mode,
  random = Math.random,
  { targetPattern, targetDegrees }: Pick<Settings, 'targetPattern' | 'targetDegrees'> = DEFAULT_SETTINGS,
): Simulation {
  const plannedTravel = targetPattern === 'set' ? targetDegrees / DEGREES_PER_RADIAN : randomTravel(random)
  return {
    angle: 0,
    velocity: 0,
    step: 0,
    target: plannedTravel,
    plannedTravel,
    targetStep: 0,
    previousTargetStep: 0,
    pulseStep: 0,
    arrivalStep: null,
    targetPattern,
    returning: false,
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

/** Calculate the motor command without converting angles for the display. */
function readTorques(state: Simulation, settings: Settings) {
  const error = state.target - state.angle
  return state.mode === 'pid'
    ? pidTorque(settings, error, state.accumulatedError, state.velocity)
    : { p: null, i: null, d: null, motor: openLoopTorque(state.plannedTravel, (state.step - state.pulseStep) * STEP_SECONDS) }
}

/** Read motion and torques at the same simulated instant. */
export function readSample(state: Simulation, settings: Settings) {
  return {
    time: state.step * STEP_SECONDS,
    angle: sampleAngle(state.angle, state.targetPattern),
    velocity: state.velocity * DEGREES_PER_RADIAN,
    target: sampleAngle(state.target, state.targetPattern),
    wrapsAngle: state.targetPattern === 'random',
    error: (state.target - state.angle) * DEGREES_PER_RADIAN,
    mode: state.mode,
    ...readTorques(state, settings),
    gravity: gravityCounterTorque(settings, state.angle),
  }
}

export type Sample = ReturnType<typeof readSample>

/** Advance physics, holding a reached target briefly so its marker can pulse. */
export function stepSimulation(state: Simulation, settings: Settings, random = Math.random): Simulation {
  const arm = stepArm(state, settings, readTorques(state, settings).motor)
  const nearTarget = Math.abs(state.target - arm.angle) <= ANGLE_TOLERANCE
    && Math.abs(arm.velocity) <= VELOCITY_TOLERANCE
  const dwell = nearTarget ? state.dwell + 1 : 0
  const step = state.step + 1
  const next = { ...state, ...arm, step, dwell }

  if (state.mode === 'pid') next.accumulatedError += (state.target - state.angle) * STEP_SECONDS

  const timedOut = state.arrivalStep === null && dwell < DWELL_STEPS && step - state.targetStep >= TIMEOUT_STEPS
  const stationary = state.targetPattern === 'set' && settings.targetDegrees === 0
  const pulseFinished = state.arrivalStep !== null && step - state.arrivalStep >= PULSE_STEPS
  if (stationary && pulseFinished) return next
  if (timedOut || pulseFinished) {
    const returning = !state.returning
    const target = state.targetPattern === 'set'
      ? (returning ? 0 : settings.targetDegrees / DEGREES_PER_RADIAN)
      : arm.angle + randomTravel(random)
    return {
      ...next,
      target,
      plannedTravel: target - arm.angle,
      returning,
      targetStep: step,
      previousTargetStep: state.targetStep,
      pulseStep: step,
      arrivalStep: null,
      accumulatedError: 0,
      dwell: 0,
      lastResult: timedOut
        ? { angle: sampleAngle(state.target, state.targetPattern), reached: false, elapsed: (step - state.targetStep) * STEP_SECONDS }
        : state.lastResult,
    }
  }

  if (state.arrivalStep === null && dwell >= DWELL_STEPS) {
    next.arrivalStep = step
    next.lastResult = { angle: sampleAngle(state.target, state.targetPattern), reached: true, elapsed: (step - state.targetStep) * STEP_SECONDS }
  }
  return next
}
