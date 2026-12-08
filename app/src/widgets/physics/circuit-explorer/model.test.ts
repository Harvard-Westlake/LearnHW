import { describe, expect, it } from 'vitest'
import { BOARD_HEIGHT, BOARD_WIDTH, addResistor, anchorAt, diagnose, drawWire, initialCircuit, layout, measure, nearestWire, parts, place, position, positiveValue, reductions, relocate, remove, resistanceValue, wireSites, type Circuit, type Edge, type Point, type Resistor } from './model'

function raw(nodes: string[], resistorEdges: [string, string, number][], wires: [string, string][] = []): Circuit {
  const points = nodes.map((id, i) => ({ id, x: 80 + i * 120, y: 100 }))
  const connect = (from: string, to: string) => [points.find(n => n.id === from)!, points.find(n => n.id === to)!]
  const edges: Edge[] = wires.map(([from, to], i) => ({ kind: 'wire', id: `w${i}`, from, to, points: connect(from, to) }))
  edges.push(...resistorEdges.map(([from, to, resistance], i): Resistor => ({ kind: 'resistor', id: `r${i + 1}`, from, to, resistance, points: connect(from, to), at: connect(from, to)[0] })))
  return { nodes: points, edges, serial: 100, positive: nodes[0], negative: nodes[nodes.length - 1] }
}
function ring(): Circuit {
  let c = initialCircuit()
  const segments: [Point, Point][] = [
    [{ x: 80, y: 240 }, { x: 80, y: 100 }], [{ x: 80, y: 100 }, { x: 320, y: 100 }],
    [{ x: 400, y: 100 }, { x: 720, y: 100 }], [{ x: 720, y: 100 }, { x: 720, y: 520 }],
    [{ x: 720, y: 520 }, { x: 80, y: 520 }], [{ x: 80, y: 520 }, { x: 80, y: 320 }],
  ]
  for (const [a, b] of segments) c = drawWire(c, a, b)
  return c
}
function parallel(): Circuit {
  let c = ring()
  c = drawWire(c, { x: 320, y: 100 }, { x: 320, y: 300 })
  c = drawWire(c, { x: 320, y: 300 }, { x: 400, y: 300 })
  c = drawWire(c, { x: 400, y: 300 }, { x: 400, y: 100 })
  return place(c, nearestWire(c, { x: 360, y: 300 })!, 20, 'r2')
}

describe('general electrical solver', () => {
  it('obeys series loop voltages', () => {
    const result = measure(raw(['p', 'a', 'b', 'n'], [['p', 'a', 10], ['a', 'b', 20], ['b', 'n', 30]]), 12)
    expect(result.resistance).toBeCloseTo(60)
    expect(result.components.map(r => Number(r.current!.toFixed(5)))).toEqual([.2, .2, .2])
    expect(result.components.reduce((sum, r) => sum + r.voltage!, 0)).toBeCloseTo(12)
  })
  it('obeys parallel junction currents', () => {
    const result = measure(raw(['p', 'n'], [['p', 'n', 10], ['p', 'n', 20], ['p', 'n', 30]]), 12)
    expect(result.resistance).toBeCloseTo(60 / 11)
    expect(result.components.map(r => r.voltage)).toEqual([12, 12, 12])
    expect(result.components.reduce((sum, r) => sum + r.current!, 0)).toBeCloseTo(result.current)
  })
  it('solves a bridge across two built branches', () => {
    const circuit = raw(['p', 'a', 'b', 'n'], [['p', 'a', 10], ['a', 'n', 20], ['p', 'b', 20], ['b', 'n', 10], ['a', 'b', 10]])
    const result = measure(circuit, 10)
    expect(result.resistance).toBeCloseTo(14)
    expect(result.components[4].current).toBeCloseTo(1 / 7)
    expect(reductions(circuit, new Map(parts(circuit).map(r => [r.id, r.id.toUpperCase()]))).complete).toBe(false)
    expect(result.components.reduce((sum, r) => sum + r.voltage! * r.current!, 0)).toBeCloseTo(10 * result.current)
  })
  it('does not infer electrical connections from crossing or overlapping routes', () => {
    const c = raw(['p', 'a', 'b', 'n'], [['p', 'a', 10], ['a', 'n', 20], ['p', 'b', 20], ['b', 'n', 10]])
    const result = measure(c, 9)
    expect(result.resistance).toBeCloseTo(15)
  })
  it('handles isolated components and open circuits without a singular matrix', () => {
    const c = raw(['p', 'a', 'b', 'c', 'n'], [['p', 'n', 10], ['b', 'c', 20]])
    expect(measure(c, 9).components[1]).toMatchObject({ current: 0, voltage: 0 })
    expect(measure(raw(['p', 'a', 'n'], [['p', 'a', 10]]), 9)).toMatchObject({ current: 0, resistance: Infinity })
  })
  it('handles a zero-ohm series link and detects a short', () => {
    const result = measure(raw(['p', 'a', 'n'], [['p', 'a', 0], ['a', 'n', 10]]), 9)
    expect(result.components[0]).toMatchObject({ voltage: 0, current: .9 })
    const short = measure(raw(['p', 'n'], [['p', 'n', 0], ['p', 'n', 10]]), 9)
    expect(short).toMatchObject({ shorted: true, resistance: 0, current: Infinity })
    expect(short.components.every(r => r.current === null && r.voltage === null)).toBe(true)
  })
  it('marks a current split between ideal zero-ohm branches as indeterminate', () => {
    const result = measure(raw(['p', 'a', 'n'], [['p', 'a', 10], ['a', 'n', 0], ['a', 'n', 0]]), 9)
    expect(result.components.map(r => r.current)).toEqual([.9, null, null])
  })
})


describe('manual straight wires', () => {
  it('starts with a battery and a disconnected resistor, with no automatic wires', () => {
    const c = initialCircuit()
    expect(parts(c)).toHaveLength(1)
    expect(c.edges.filter(e => e.kind === 'wire')).toHaveLength(0)
    expect(wireSites(c)).toEqual([])
    expect(measure(c, 9)).toMatchObject({ current: 0, resistance: Infinity })
  })
  it('adds exactly the requested straight line, including diagonal lines', () => {
    const c = drawWire(initialCircuit(), { x: 80, y: 240 }, { x: 320, y: 100 })
    const wires = c.edges.filter(e => e.kind === 'wire')
    expect(wires).toHaveLength(1)
    expect(wires[0].points.map(({ x, y }) => ({ x, y }))).toEqual([{ x: 80, y: 240 }, { x: 320, y: 100 }])
    expect(measure(c, 9).current).toBe(0)
  })
  it('conducts only when the user completes the battery/resistor path', () => {
    const c = ring()
    expect(c.edges.filter(e => e.kind === 'wire')).toHaveLength(6)
    expect(measure(c, 9)).toMatchObject({ current: .9, resistance: 10 })
  })
  it('supports a manually drawn parallel branch without generating any routes', () => {
    const c = parallel()
    expect(measure(c, 9).resistance).toBeCloseTo(20 / 3)
    for (const edge of c.edges) expect(edge.points).toHaveLength(2)
  })
  it('does not join intermediate crossings but does join an explicit endpoint', () => {
    let c = initialCircuit(true)
    c = drawWire(c, { x: 80, y: 240 }, { x: 720, y: 240 })
    c = drawWire(c, { x: 80, y: 320 }, { x: 400, y: 320 })
    c = drawWire(c, { x: 400, y: 320 }, { x: 400, y: 160 })
    expect(measure(c, 9).shorted).toBe(false)
    expect(c.nodes.some(n => n.x === 400 && n.y === 240)).toBe(false)
    c = drawWire(c, { x: 400, y: 240 }, { x: 600, y: 240 })
    expect(measure(c, 9).shorted).toBe(true)
    expect(c.nodes.filter(n => n.x === 400 && n.y === 240)).toHaveLength(1)
  })
  it('connects a drawn line through an existing explicit junction', () => {
    let c = initialCircuit(true)
    c = drawWire(c, { x: 400, y: 160 }, { x: 400, y: 240 })
    c = drawWire(c, { x: 80, y: 240 }, { x: 720, y: 240 })
    const middle = c.nodes.find(n => n.x === 400 && n.y === 240)!
    expect(c.edges.filter(e => e.from === middle.id || e.to === middle.id)).toHaveLength(3)
  })
  it('snaps near terminals and wires but not distant resistor insertions', () => {
    const c = ring()
    expect(anchorAt(c, { x: 84, y: 243 })).toEqual({ x: 80, y: 240 })
    expect(anchorAt(c, { x: 500, y: 514 })).toEqual({ x: 500, y: 520 })
    expect(nearestWire(c, { x: 440, y: 320 })).toBeNull()
  })
  it('rejects lines through component bodies, outside the board, or of zero length', () => {
    const c = initialCircuit()
    expect(() => drawWire(c, { x: 320, y: 100 }, { x: 400, y: 100 })).toThrow('component')
    expect(() => drawWire(c, { x: 80, y: 240 }, { x: 80, y: 320 })).toThrow('component')
    expect(() => drawWire(c, { x: 80, y: 240 }, { x: 900, y: 200 })).toThrow('inside')
    expect(() => drawWire(c, { x: 80, y: 240 }, { x: 80, y: 240 })).toThrow('different')
  })
  it('does not duplicate an existing wire', () => {
    const c = drawWire(initialCircuit(), { x: 80, y: 240 }, { x: 320, y: 100 })
    const next = drawWire(c, { x: 320, y: 100 }, { x: 80, y: 240 })
    expect(next.edges).toHaveLength(c.edges.length)
  })
})

describe('insert on a drawn wire', () => {
  it('supports every wire around a manually drawn loop', () => {
    const c = ring()
    expect(wireSites(c)).toHaveLength(6)
    for (const site of wireSites(c)) {
      const next = place(c, site, 20, 'r2')
      expect(measure(next, 9).resistance).toBeCloseTo(30)
      expect(parts(next)).toHaveLength(2)
    }
  })
  it('does not create wires when an insertion has no real wire target', () => {
    const c = initialCircuit()
    expect(() => place(c, { kind: 'wire', edge: 'missing', point: { x: 440, y: 320 } }, 22, 'r2')).toThrow('Draw a wire first')
    expect(c.edges).toHaveLength(1)
  })
  it('aligns a resistor with a diagonal wire', () => {
    let c = drawWire(initialCircuit(), { x: 440, y: 300 }, { x: 640, y: 500 })
    c = place(c, nearestWire(c, { x: 540, y: 400 })!, 22, 'r2')
    const part = parts(c).find(r => r.id === 'r2')!
    expect(position(part).angle).toBeCloseTo(45)
    expect(part.points[1].x - part.points[0].x).toBeCloseTo(part.points[1].y - part.points[0].y)
    expect(measure(c, 9).current).toBe(0)
  })
  it('gives the same measurements when resistor insertion and branch drawing are reordered', () => {
    const first = ring()
    const middle = nearestWire(first, { x: 400, y: 520 })!
    let c = place(first, middle, 10, 'r3')
    c = drawWire(c, { x: 320, y: 100 }, { x: 320, y: 300 })
    c = drawWire(c, { x: 320, y: 300 }, { x: 400, y: 300 })
    c = drawWire(c, { x: 400, y: 300 }, { x: 400, y: 100 })
    c = place(c, nearestWire(c, { x: 360, y: 300 })!, 20, 'r2')
    const reversed = place(parallel(), nearestWire(parallel(), { x: 400, y: 520 })!, 10, 'r3')
    expect(measure(c, 9).resistance).toBeCloseTo(measure(reversed, 9).resistance)
  })
})

describe('manual removal, movement, and fixed bounds', () => {
  it('deleting a resistor leaves the drawn wires unchanged and opens the circuit', () => {
    const c = ring(), next = remove(c, 'r1')
    expect(next.edges).toEqual(c.edges.filter(e => e.kind === 'wire'))
    expect(measure(next, 9)).toMatchObject({ current: 0, resistance: Infinity, shorted: false })
  })
  it('deleting a wire does not reconnect or reroute any other wire', () => {
    const c = ring(), wire = c.edges.find(e => e.kind === 'wire')!
    const next = remove(c, wire.id)
    expect(next.edges).toEqual(c.edges.filter(e => e.id !== wire.id))
    expect(measure(next, 9).current).toBe(0)
  })
  it('moving a resistor disconnects it and keeps all drawn wires in place', () => {
    const c = ring(), next = relocate(c, 'r1', { x: 500, y: 300 })
    expect(next.edges.filter(e => e.kind === 'wire')).toEqual(c.edges.filter(e => e.kind === 'wire'))
    expect(parts(next)).toHaveLength(1)
    expect(position(parts(next)[0])).toMatchObject({ x: 500, y: 300 })
    expect(measure(next, 9).current).toBe(0)
  })
  it('keeps the board the same size and rejects components outside it', () => {
    expect(layout()).toEqual({ viewWidth: BOARD_WIDTH, viewHeight: BOARD_HEIGHT })
    expect(() => relocate(initialCircuit(), 'r1', { x: 880, y: 300 })).toThrow('inside')
    expect(() => drawWire(initialCircuit(), { x: 40, y: 40 }, { x: 40, y: 700 })).toThrow('inside')
  })
  it('preserves group reductions for manually drawn circuits', () => {
    const c = parallel(), result = reductions(c, new Map(parts(c).map(r => [r.id, r.id.toUpperCase()])))
    expect(result.complete).toBe(true)
    expect(result.steps[0].kind).toBe('parallel')
    expect(result.steps[0].result).toBeCloseTo(measure(c, 9).resistance)
  })
  it('continues validating resistor and battery values', () => {
    for (const raw of ['0', '4.7', '100']) expect(resistanceValue(raw)).toBe(Number(raw))
    for (const raw of ['', ' ', '-1', '100.1', 'abc', 'Infinity']) expect(resistanceValue(raw)).toBeNull()
    expect(positiveValue('0')).toBeNull()
    expect(positiveValue('9')).toBe(9)
  })
})


describe('free resistor placement and visible diagnostics', () => {
  it('places a new resistor on an empty area without adding wires or current', () => {
    const c = initialCircuit()
    const next = addResistor(c, { x: 500, y: 320 }, 22, 'r2')
    expect(parts(next)).toHaveLength(2)
    expect(position(parts(next).find(r => r.id === 'r2')!)).toMatchObject({ x: 500, y: 320 })
    expect(next.edges.filter(e => e.kind === 'wire')).toEqual([])
    expect(measure(next, 9).current).toBe(0)
    expect(diagnose(next).openNodes.size).toBe(6)
    expect(parts(c)).toHaveLength(1)
  })
  it('conducts through a freely placed resistor only after manual connection', () => {
    let c = addResistor(initialCircuit(), { x: 500, y: 320 }, 22, 'r2')
    for (const [a, b] of [
      [{ x: 80, y: 240 }, { x: 300, y: 240 }],
      [{ x: 300, y: 240 }, { x: 460, y: 320 }],
      [{ x: 540, y: 320 }, { x: 620, y: 440 }],
      [{ x: 620, y: 440 }, { x: 80, y: 320 }],
    ]) c = drawWire(c, a, b)
    expect(measure(c, 9).resistance).toBeCloseTo(22)
    expect(measure(c, 9).components.find(r => r.id === 'r2')!.current).toBeCloseTo(9 / 22)
    expect(diagnose(c).openNodes).toEqual(new Set(['a', 'b']))
  })
  it('rejects out-of-bounds, overlapping, invalid-value and over-capacity placements', () => {
    const c = initialCircuit()
    expect(() => addResistor(c, { x: 880, y: 200 }, 22, 'r2')).toThrow('inside')
    expect(() => addResistor(c, { x: 360, y: 100 }, 22, 'r2')).toThrow('open position')
    expect(() => addResistor(c, { x: 500, y: 320 }, 101, 'r2')).toThrow('0 to 100')
    let full = c
    for (const [i, point] of [{ x: 540, y: 100 }, { x: 720, y: 100 }, { x: 360, y: 300 }, { x: 540, y: 300 }].entries()) full = addResistor(full, point, 10, `r${i + 2}`)
    expect(() => addResistor(full, { x: 720, y: 300 }, 10, 'r6')).toThrow('five')
  })
  it('marks unconnected battery and resistor terminals, and clears them when wired', () => {
    expect(diagnose(initialCircuit()).openNodes).toEqual(new Set(['p', 'n', 'a', 'b']))
    expect(diagnose(ring()).openNodes.size).toBe(0)
    const c = ring(), wire = c.edges.find(e => e.kind === 'wire')!
    expect(diagnose(remove(c, wire.id)).openNodes.size).toBeGreaterThan(0)
  })
  it('finds a real zero-resistance path and excludes positive-value resistors', () => {
    let c = ring()
    c = drawWire(c, { x: 320, y: 100 }, { x: 320, y: 300 })
    c = drawWire(c, { x: 320, y: 300 }, { x: 400, y: 300 })
    c = drawWire(c, { x: 400, y: 300 }, { x: 400, y: 100 })
    const status = diagnose(c)
    expect(measure(c, 9).shorted).toBe(true)
    expect(status.shortNodes.has('p') && status.shortNodes.has('n')).toBe(true)
    expect(status.shortEdges.has('r1')).toBe(false)
    expect(status.shortEdges.size).toBeGreaterThan(0)
    for (const id of status.shortEdges) {
      const edge = c.edges.find(e => e.id === id)!
      expect(edge.kind === 'wire' || edge.resistance === 0).toBe(true)
    }
    const highlighted = [...status.shortEdges][0]
    expect(diagnose(remove(c, highlighted)).shortEdges.size).toBe(0)
  })
  it('includes zero-ohm resistors in a short-circuit highlight', () => {
    const c = raw(['p', 'n'], [['p', 'n', 0], ['p', 'n', 10]])
    expect(diagnose(c).shortEdges).toEqual(new Set(['r1']))
    expect(diagnose(ring()).shortEdges.size).toBe(0)
  })
  it('marks disconnected battery paths even when they form closed local loops', () => {
    const c = raw(['p', 'a', 'b', 'n'], [], [['p', 'a'], ['a', 'p'], ['n', 'b'], ['b', 'n']])
    expect(diagnose(c).openNodes.has('p')).toBe(true)
    expect(diagnose(c).openNodes.has('n')).toBe(true)
    expect(diagnose(c).shortEdges.size).toBe(0)
  })
})
