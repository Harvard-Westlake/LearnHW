import type { Point } from './model'

export type WireGesture = {
  start: Point
  clientStart: Point
  pointerId: number
  moved: boolean
  wireId: string | null
}
const DRAG_DISTANCE = 8

export function moveWireGesture(gesture: WireGesture, pointerId: number, client: Point): WireGesture {
  if (pointerId !== gesture.pointerId || gesture.moved || Math.hypot(client.x - gesture.clientStart.x, client.y - gesture.clientStart.y) <= DRAG_DISTANCE) return gesture
  return { ...gesture, moved: true }
}

export function endWireGesture(gesture: WireGesture, pointerId: number, client: Point, inside: boolean) {
  if (pointerId !== gesture.pointerId) return { kind: 'ignore' as const }
  if (!inside) return { kind: 'cancel' as const }
  return moveWireGesture(gesture, pointerId, client).moved
    ? { kind: 'draw' as const, start: gesture.start }
    : { kind: 'select' as const, id: gesture.wireId }
}
