import { describe, expect, it } from 'vitest'
import { openLoopTorque, pidTorque } from './controllers'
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

describe('joint controllers', () => {
  it('adds the P, I and D contributions from the worked example', () => {
    const torque = pidTorque({ kp: 4, ki: 2, kd: 1 }, 0.5, 0.3, 0.8)
    expect(torque.p).toBe(2)
    expect(torque.i).toBe(0.6)
    expect(torque.d).toBe(-0.8)
    expect(torque.motor).toBeCloseTo(1.8)
  })

  it('keeps D tied to motion when the target changes', () => {
    const gains = { kp: 4, ki: 2, kd: 1 }
    expect(pidTorque(gains, 0.5, 0, 0.8).d).toBe(pidTorque(gains, -0.5, 0, 0.8).d)
  })

  it('plays fixed drive and braking pulses before releasing the motor', () => {
    expect(openLoopTorque(1, 0)).toBeGreaterThan(0)
    expect(openLoopTorque(1, 0.2)).toBe(openLoopTorque(1, 0))
    expect(openLoopTorque(1, 0.5)).toBeLessThan(0)
    expect(openLoopTorque(-1, 0.5)).toBe(-openLoopTorque(1, 0.5))
    expect(openLoopTorque(1, 0.9)).toBe(0)
  })
})
