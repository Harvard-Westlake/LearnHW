import { describe, expect, it } from 'vitest'
import { openLoopTorque, pidTorque } from './controllers'
import { createSimulation, DEFAULT_SETTINGS, readSample, stepSimulation, switchMode } from './model'
import { gravityCounterTorque, rotationalInertia, stepArm, STEP_SECONDS } from './physics'
import { parseSettings } from './settings'

const arm = { mass: 1, length: 0.6, gravity: 9.81 }

describe('saved settings', () => {
  it('restores valid inputs and fills in defaults for invalid fields', () => {
    const loaded = parseSettings('{"mode":"open","mass":2,"gravity":9.81,"length":-1,"kp":"4","ki":2.06}')
    expect(loaded).toEqual({ ...DEFAULT_SETTINGS, mass: 2, gravity: 9.81, ki: 2.1 })
    expect(parseSettings('null')).toEqual(DEFAULT_SETTINGS)
  })
})

describe('joint physics', () => {
  it('scales horizontal holding torque with mass and reverses its sign across vertical', () => {
    const horizontal = Math.PI / 2
    expect(gravityCounterTorque(arm, horizontal)).toBeCloseTo(-2.943)
    expect(gravityCounterTorque({ ...arm, mass: 2 }, horizontal)).toBeCloseTo(-5.886)
    expect(gravityCounterTorque(arm, -horizontal)).toBeCloseTo(2.943)
    expect(gravityCounterTorque(arm, 0)).toBe(0)
    expect(gravityCounterTorque({ ...arm, gravity: 0 }, horizontal)).toBe(0)
  })

  it('balances gravity when motor torque equals holding torque', () => {
    const state = { angle: Math.PI / 2, velocity: 0 }
    expect(stepArm(state, arm, gravityCounterTorque(arm, state.angle))).toEqual(state)
    expect(stepArm(state, arm, 0).velocity).toBeGreaterThan(0)
  })

  it('plots the net external load from gravity and friction with the applied sign', () => {
    const state = { ...createSimulation('pid'), angle: Math.PI / 2, velocity: 1 }
    expect(readSample(state, { ...DEFAULT_SETTINGS, ...arm }).externalTorque).toBeCloseTo(2.743)
    expect(readSample(state, DEFAULT_SETTINGS).externalTorque).toBeCloseTo(-0.2)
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
  it.each(['pid', 'open'] as const)('reaches targets on both halves of the circle in %s mode', mode => {
    const settings = { ...DEFAULT_SETTINGS, mode }
    const firstDraw = () => 0.5625
    const secondDraw = () => 0.875
    let state = createSimulation(mode, firstDraw)
    expect(readSample(state, settings).target).toBeCloseTo(45)
    const reached = []
    for (let step = 0; step < 7000 && reached.length < 2; step++) {
      const next = stepSimulation(state, settings, secondDraw)
      if (next.lastResult && next.lastResult !== state.lastResult) reached.push(next.lastResult)
      state = next
    }
    expect(reached).toHaveLength(2)
    expect(reached[0]).toMatchObject({ angle: expect.closeTo(45), reached: true })
    expect(reached[1].angle).toBeGreaterThan(90)
    expect(reached[1].reached).toBe(true)
  })

  it('holds the reached target for the pulse and records its arrival time', () => {
    const random = () => 0.5625
    let state = createSimulation('pid', random)
    while (state.arrivalStep === null && state.step < 4000) state = stepSimulation(state, DEFAULT_SETTINGS, random)
    expect(state.arrivalStep).toBe(state.step)
    expect(state.lastResult).toEqual({ angle: expect.closeTo(45), reached: true, elapsed: state.step * STEP_SECONDS })
    const reachedTarget = state.target
    for (let step = 0; step < 299; step++) state = stepSimulation(state, DEFAULT_SETTINGS, random)
    expect(state.target).toBe(reachedTarget)
    state = stepSimulation(state, DEFAULT_SETTINGS, random)
    expect(state.target).not.toBe(reachedTarget)
    expect(state.arrivalStep).toBeNull()
    expect(state.lastResult?.reached).toBe(true)
  })

  it('makes a full clockwise turn and reverses to vertical for a 360° set position', () => {
    const settings = { ...DEFAULT_SETTINGS, targetPattern: 'set' as const, targetDegrees: 360 }
    let state = createSimulation('pid', Math.random, settings)
    expect(readSample(state, settings).target).toBeCloseTo(360)
    expect(readSample(state, settings).error).toBeCloseTo(360)
    const reached = []
    let maximum = 0
    for (let step = 0; step < 9000 && reached.length < 2; step++) {
      const next = stepSimulation(state, settings)
      const sample = readSample(next, settings)
      maximum = Math.max(maximum, sample.angle)
      if (next.lastResult && next.lastResult !== state.lastResult) reached.push(next.lastResult)
      state = next
    }
    expect(maximum).toBeGreaterThan(358)
    expect(reached).toEqual([
      { angle: expect.closeTo(360), reached: true, elapsed: expect.any(Number) },
      { angle: 0, reached: true, elapsed: expect.any(Number) },
    ])
  })

  it('keeps the angle error continuous and signed across the display boundary', () => {
    const state = { ...createSimulation('pid'), target: 181 * Math.PI / 180 }
    const before = readSample({ ...state, angle: 179 * Math.PI / 180 }, DEFAULT_SETTINGS)
    const after = readSample({ ...state, angle: 183 * Math.PI / 180 }, DEFAULT_SETTINGS)
    expect(before.error).toBeCloseTo(2)
    expect(after.error).toBeCloseTo(-2)
  })

  it('times out with zero gains and starts the next target at the current angle', () => {
    const settings = { ...DEFAULT_SETTINGS, kp: 0, ki: 0, kd: 0 }
    let state = createSimulation('pid', () => 0.5625)
    for (let step = 0; step < 4000; step++) state = stepSimulation(state, settings, () => 0)
    expect(state.lastResult).toEqual({ angle: expect.closeTo(45), reached: false, elapsed: 8 })
    expect(readSample(state, settings).target).toBeCloseTo(-30)
    expect(state.angle).toBe(0)
    expect(state.accumulatedError).toBe(0)
    expect(state.targetStep).toBe(4000)
    for (let step = 0; step < 4000; step++) state = stepSimulation(state, settings, () => 0.75)
    expect(state.targetStep).toBe(8000)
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
