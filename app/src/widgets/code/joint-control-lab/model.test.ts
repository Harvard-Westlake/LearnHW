import { describe, expect, it } from 'vitest'
import { openLoopTorque, pidTorque } from './controllers'
import { createSimulation, DEFAULT_SETTINGS, readSample, stepSimulation, switchMode } from './model'
import { gravityCounterTorque, rotationalInertia, stepArm, STEP_SECONDS } from './physics'
import { parseSettings } from './settings'

const arm = { mass: 1, length: 0.6, gravity: 9.81 }

describe('saved settings', () => {
  it('restores valid inputs and fills in defaults for invalid fields', () => {
    const loaded = parseSettings('{"mode":"open","mass":2,"gravity":9.81,"length":-1,"kp":"4","ki":2.06}')
    expect(loaded).toEqual({ ...DEFAULT_SETTINGS, mode: 'open', mass: 2, gravity: 9.81, ki: 2.1 })
    expect(parseSettings('null')).toEqual(DEFAULT_SETTINGS)
  })
})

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

describe('automatic targets', () => {
  it.each(['pid', 'open'] as const)('reaches each default target in %s mode', mode => {
    const settings = { ...DEFAULT_SETTINGS, mode }
    let state = createSimulation(mode)
    expect(readSample(state, settings).target).toBe(45)
    const reached = []
    for (let step = 0; step < 3000; step++) {
      const next = stepSimulation(state, settings)
      if (next.lastResult && next.lastResult !== state.lastResult) reached.push(next.lastResult)
      state = next
    }
    expect(reached.slice(0, 4)).toEqual([45, -30, 20, 0].map(angle => ({
      angle: expect.closeTo(angle),
      reached: true,
    })))
  })

  it('times out with zero gains and starts the next target at the current angle', () => {
    const settings = { ...DEFAULT_SETTINGS, kp: 0, ki: 0, kd: 0 }
    let state = createSimulation('pid')
    for (let step = 0; step < 4000; step++) state = stepSimulation(state, settings)
    expect(state.lastResult).toEqual({ angle: 45, reached: false })
    expect(readSample(state, settings).target).toBeCloseTo(-30)
    expect(state.angle).toBe(0)
    expect(state.accumulatedError).toBe(0)
  })

  it('keeps arm motion and the target timer when changing modes', () => {
    const state = { ...createSimulation('pid'), angle: 0.2, velocity: 0.8, step: 40, accumulatedError: 0.5 }
    const switched = switchMode(state, 'open')
    expect(switched).toMatchObject({ angle: 0.2, velocity: 0.8, targetStep: 0, pulseStep: 40, accumulatedError: 0 })
    expect(readSample(switched, { ...DEFAULT_SETTINGS, mass: 3, gravity: 9.81 }).motor)
      .toBe(readSample(switched, DEFAULT_SETTINGS).motor)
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
