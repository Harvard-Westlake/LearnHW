export interface ArmParameters {
  mass: number
  length: number
  gravity: number
}

export interface ArmState {
  angle: number
  velocity: number
}

export const STEP_SECONDS = 1 / 500
export const DAMPING = 0.2
export const DEGREES_PER_RADIAN = 180 / Math.PI

/** Calculate the rotational inertia of a uniform arm pivoted at one end. */
export function rotationalInertia({ mass, length }: ArmParameters) {
  return mass * length ** 2 / 3
}

/** Find the signed holding torque at a clockwise angle measured from straight up. */
export function gravityCounterTorque({ mass, length, gravity }: ArmParameters, angle: number) {
  return 0 - mass * gravity * (length / 2) * Math.sin(angle)
}

/** Combine the signed load from gravity and joint friction acting on the arm. */
export function externalTorque(arm: ArmState, parameters: ArmParameters) {
  return 0 - gravityCounterTorque(parameters, arm.angle) - DAMPING * arm.velocity
}

/** Update velocity before position to integrate the arm at a fixed time step. */
export function stepArm(arm: ArmState, parameters: ArmParameters, motorTorque: number): ArmState {
  const netTorque = motorTorque + externalTorque(arm, parameters)
  const velocity = arm.velocity + netTorque / rotationalInertia(parameters) * STEP_SECONDS
  return { angle: arm.angle + velocity * STEP_SECONDS, velocity }
}
