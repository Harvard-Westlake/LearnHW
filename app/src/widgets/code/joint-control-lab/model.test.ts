import { describe, expect, it } from 'vitest'
import { gravityCounterTorque, rotationalInertia, stepArm, STEP_SECONDS } from './physics'

const arm = { mass: 1, length: 0.6, gravity: 9.81 }

describe('joint physics', () => {
  it('scales horizontal holding torque with mass and reverses its sign across vertical', () => {
    const horizontal = Math.PI / 2
    expect(gravityCounterTorque(arm, horizontal)).toBeCloseTo(2.943)
    expect(gravityCounterTorque({ ...arm, mass: 2 }, horizontal)).toBeCloseTo(5.886)
    expect(gravityCounterTorque(arm, -horizontal)).toBeCloseTo(-2.943)
    expect(gravityCounterTorque(arm, 0)).toBe(0)
    expect(gravityCounterTorque({ ...arm, gravity: 0 }, horizontal)).toBe(0)
  })

  it('balances gravity when motor torque equals holding torque', () => {
    const state = { angle: Math.PI / 2, velocity: 0 }
    expect(stepArm(state, arm, gravityCounterTorque(arm, state.angle))).toEqual(state)
    expect(stepArm(state, arm, 0).velocity).toBeLessThan(0)
  })

  it('changes acceleration according to rotational inertia', () => {
    const start = { angle: 0, velocity: 0 }
    const light = stepArm(start, arm, 1)
    const heavy = stepArm(start, { ...arm, mass: 2 }, 1)
    expect(light.velocity).toBeCloseTo(STEP_SECONDS / rotationalInertia(arm))
    expect(heavy.velocity).toBeCloseTo(light.velocity / 2)
  })
})
