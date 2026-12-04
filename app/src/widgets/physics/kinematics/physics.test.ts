import { describe, expect, it } from 'vitest'
import { distance, displacement, matchingEquation, motionDescription, position, turnaround, velocity, zeroCrossings } from './physics'
import { defaults, restore } from './state'

describe('constant acceleration motion', () => {
  it('handles stationary motion and zero acceleration without division by zero', () => {
    const motion = { x0: 4, v0: 0, a: 0 }
    expect(position(motion, 10)).toBe(4)
    expect(velocity(motion, 10)).toBe(0)
    expect(turnaround(motion)).toBeNull()
    expect(distance(motion, 10)).toBe(0)
    expect(zeroCrossings(motion)).toEqual([])
    expect(zeroCrossings({ ...motion, x0: 0 })).toBe('always')
  })
  it('distinguishes distance and displacement across a turnaround', () => {
    const motion = { x0: 5, v0: -4, a: 2 }
    expect(turnaround(motion)).toBe(2)
    expect(displacement(motion, 4)).toBe(0)
    expect(distance(motion, 4)).toBe(8)
    expect(distance(motion, 1)).toBe(3)
    expect(distance(motion, 2)).toBe(4)
    expect(position(motion, 4)).toBe(5)
  })
  it('does not count a past or initial zero velocity as a future turnaround', () => {
    expect(turnaround({ x0: 0, v0: 3, a: 1 })).toBeNull()
    expect(turnaround({ x0: 0, v0: 0, a: -9.8 })).toBeNull()
  })
  it('handles an upward throw and the return to the origin', () => {
    const motion = { x0: 0, v0: 9.8, a: -9.8 }
    expect(turnaround(motion)).toBe(1)
    expect(position(motion, 1)).toBeCloseTo(4.9)
    expect(zeroCrossings(motion)).toEqual([0, 2])
    expect(distance(motion, 2)).toBeCloseTo(9.8)
  })
  it('returns both future origin crossings, one repeated root, or no roots', () => {
    expect(zeroCrossings({ x0: 3, v0: -4, a: 2 })).toEqual([1, 3])
    expect(zeroCrossings({ x0: 4, v0: -4, a: 2 })).toEqual([2])
    expect(zeroCrossings({ x0: 5, v0: -4, a: 2 })).toEqual([])
    expect(zeroCrossings({ x0: 4, v0: -2, a: 0 })).toEqual([2])
    expect(zeroCrossings({ x0: 4, v0: 2, a: 0 })).toEqual([])
  })
  it('classifies speed using the signs of velocity and acceleration', () => {
    const motion = { x0: 0, v0: -4, a: 2 }
    expect(motionDescription(motion, 1)).toBe('Slowing down')
    expect(motionDescription(motion, 2)).toBe('Instantaneously at rest')
    expect(motionDescription(motion, 3)).toBe('Speeding up')
  })
  it.each([
    [{ x0: -10, v0: -10, a: -10 }, 10],
    [{ x0: 10, v0: 10, a: 10 }, 10],
    [{ x0: 0, v0: 7, a: 0 }, 4],
    [{ x0: 4, v0: 9.8, a: -9.8 }, 2.3],
    [{ x0: 4, v0: -3, a: 1.7 }, 0],
  ] as const)('keeps all four equation identities consistent for %j at t=%s', (motion, t) => {
    const v = velocity(motion, t), dx = displacement(motion, t)
    expect(v).toBeCloseTo(motion.v0 + motion.a * t, 9)
    expect(dx).toBeCloseTo(motion.v0 * t + 0.5 * motion.a * t ** 2, 9)
    expect(v ** 2).toBeCloseTo(motion.v0 ** 2 + 2 * motion.a * dx, 9)
    expect(dx).toBeCloseTo(0.5 * (motion.v0 + v) * t, 9)
  })
})
describe('equation selection and saved progress', () => {
  it('selects equations that omit acceleration or time', () => {
    expect(matchingEquation(['v0', 'v', 't'], 'dx')).toBe(3)
    expect(matchingEquation(['v0', 'a', 'dx'], 'v')).toBe(2)
    expect(matchingEquation(['v0', 'a'], 'v')).toBe(-1)
    expect(matchingEquation(['v0', 'v', 't'], 'v')).toBe(-1)
  })
  it('restores progress while pausing playback after a reload', () => {
    const saved = { ...defaults(), playing: true, t: 4, toggles: { ...defaults().toggles, average: true } }
    const result = restore(JSON.parse(JSON.stringify(saved)))
    expect(result.playing).toBe(false)
    expect(result.t).toBe(4)
    expect(result.toggles.average).toBe(true)
  })
  it('uses defaults for malformed data and sanitizes out-of-range values', () => {
    expect(restore(null)).toEqual(defaults())
    expect(restore('bad data')).toEqual(defaults())
    const restored = restore({ x0: 999, a: -999, t: -3, v0: 'oops', speed: 9, completedChallenges: ['stop', 'fake', 'stop'], toggles: { tangent: 'yes' } })
    expect(restored.x0).toBe(10)
    expect(restored.a).toBe(-10)
    expect(restored.t).toBe(0)
    expect(restored.v0).toBe(defaults().v0)
    expect(restored.speed).toBe(1)
    expect(restored).not.toHaveProperty('completedChallenges')
    expect(restored.toggles.tangent).toBe(true)
  })
})
