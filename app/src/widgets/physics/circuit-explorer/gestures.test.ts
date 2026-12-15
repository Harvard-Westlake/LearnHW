import { describe, expect, it } from 'vitest'
import { drawWire, initialCircuit } from './model'
import { endWireGesture, moveWireGesture, type WireGesture } from './gestures'
const gesture = (wireId: string | null = null): WireGesture => ({ start: { x: 80, y: 240 }, clientStart: { x: 100, y: 100 }, pointerId: 1, moved: false, wireId })

describe('deliberate wire dragging', () => {
  it('selects a clicked wire without drawing one, including small pointer jitter', () => {
    for (const point of [{ x: 100, y: 100 }, { x: 104, y: 103 }, { x: 108, y: 100 }]) {
      expect(endWireGesture(gesture('w1'), 1, point, true)).toEqual({ kind: 'select', id: 'w1' })
    }
  })
  it('clicking blank points or two different terminals never implicitly connects them', () => {
    const first = endWireGesture(gesture(), 1, { x: 100, y: 100 }, true)
    const second = endWireGesture({ ...gesture(), start: { x: 320, y: 100 }, clientStart: { x: 400, y: 200 } }, 1, { x: 400, y: 200 }, true)
    expect(first.kind).toBe('select'); expect(second.kind).toBe('select')
  })
  it('creates a straight segment only after movement exceeds the threshold', () => {
    const moved = moveWireGesture(gesture(), 1, { x: 250, y: 200 })
    const action = endWireGesture(moved, 1, { x: 250, y: 200 }, true)
    expect(action.kind).toBe('draw')
    if (action.kind === 'draw') expect(drawWire(initialCircuit(), action.start, { x: 320, y: 100 }).edges.filter(e => e.kind === 'wire')).toHaveLength(1)
  })
  it('cancels a drag released outside the board', () => {
    expect(endWireGesture({ ...gesture(), moved: true }, 1, { x: -20, y: -20 }, false)).toEqual({ kind: 'cancel' })
  })
  it('ignores another pointer without ending or changing the current gesture', () => {
    const current = gesture()
    expect(moveWireGesture(current, 2, { x: 400, y: 400 })).toBe(current)
    expect(endWireGesture(current, 2, { x: 400, y: 400 }, true)).toEqual({ kind: 'ignore' })
  })
  it('retains deliberate-drag intent if the pointer returns near its start', () => {
    const moved = moveWireGesture(gesture(), 1, { x: 150, y: 100 })
    expect(endWireGesture(moved, 1, { x: 104, y: 100 }, true).kind).toBe('draw')
  })
})
