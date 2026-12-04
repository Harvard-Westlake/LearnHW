import { describe, expect, it } from 'vitest'
import { initialCircuit, layout, measure, nearestWire, parts, place, position, positiveValue, reductions, remove, resistanceValue, splitWire, wireSites, type Circuit, type Edge, type Resistor } from './model'

const branch = (c: Circuit, from: string, to: string, value: number, id: string, x = 440, y = 300) => place(c, { kind: 'branch', from, to, point: { x, y } }, value, id)
const onWire = (c: Circuit, edge: string, value: number, id: string, x = 400, y = 520) => place(c, { kind: 'wire', edge, point: { x, y } }, value, id)
function raw(nodes: string[], resistorEdges: [string, string, number][], wires: [string, string][] = []): Circuit {
  const points = nodes.map((id, i) => ({ id, x: 80 + i * 120, y: 100 }))
  const connect = (from: string, to: string) => [points.find(n => n.id === from)!, points.find(n => n.id === to)!]
  const edges: Edge[] = wires.map(([from, to], i) => ({ kind: 'wire', id: `w${i}`, from, to, points: connect(from, to) }))
  edges.push(...resistorEdges.map(([from, to, resistance], i): Resistor => ({ kind: 'resistor', id: `r${i + 1}`, from, to, resistance, points: connect(from, to), at: connect(from, to)[0] })))
  return { nodes: points, edges, serial: 100, positive: nodes[0], negative: nodes[nodes.length - 1] }
}

describe('all wire locations', () => {
  it('offers placement on top, bottom, both sides, and every branch lead', () => {
    const c = initialCircuit()
    expect(new Set(wireSites(c).map(s => s.edge))).toEqual(new Set(['left-top', 'top-left', 'top-right', 'right', 'bottom', 'left-bottom']))
    for (const site of wireSites(c)) {
      const next = place(c, site, 20, 'r2')
      expect(parts(next)).toHaveLength(2)
      expect(measure(next, 9).resistance).toBeCloseTo(30)
      const at = position(parts(next).find(r => r.id === 'r2')!)
      expect(at.x >= 80 && at.x <= 720 && at.y >= 100 && at.y <= 520).toBe(true)
    }
    const next = branch(c, 'a', 'b', 20, 'r2')
    const newSites = wireSites(next).filter(s => !wireSites(c).some(old => old.edge === s.edge))
    expect(newSites.length).toBeGreaterThan(0)
    for (const site of newSites) expect(parts(place(next, site, 10, 'r3'))).toHaveLength(3)
  })
  it('preserves the physical bottom/right/left position after inserting a part', () => {
    for (const [edge, x, y, vertical] of [['bottom', 400, 520, false], ['right', 720, 300, true], ['left-bottom', 80, 420, true]] as const) {
      const next = onWire(initialCircuit(), edge, 22, 'r2', x, y)
      const p = position(parts(next).find(r => r.id === 'r2')!)
      expect(p.x).toBeCloseTo(x); expect(p.y).toBeCloseTo(y); expect(p.vertical).toBe(vertical)
    }
  })
  it('keeps every remaining lead available without requiring a long segment', () => {
    let c = onWire(initialCircuit(), 'top-left', 10, 'r2', 160, 100)
    const tiny = wireSites(c).sort((a, b) => {
      const length = (id: string) => { const e = c.edges.find(e => e.id === id)!; return Math.hypot(e.points[0].x - e.points.at(-1)!.x, e.points[0].y - e.points.at(-1)!.y) }
      return length(a.edge) - length(b.edge)
    })[0]
    c = place(c, tiny, 10, 'r3')
    expect(parts(c)).toHaveLength(3)
    expect(measure(c, 9).resistance).toBeCloseTo(30)
  })
  it('keeps the other segments of a bent wire editable after filling a short segment', () => {
    const c = initialCircuit()
    const wire = c.edges.find(e => e.id === 'top-left')!
    wire.points = [{ x: 80, y: 100 }, { x: 80, y: 140 }, { x: 320, y: 140 }, { x: 320, y: 100 }]
    const next = onWire(c, 'top-left', 20, 'r2', 80, 120)
    const site = nearestWire(next, { x: 200, y: 140 })!
    expect(site.point).toEqual({ x: 200, y: 140 })
    const completed = place(next, site, 30, 'r3')
    expect(measure(completed, 9).resistance).toBeCloseTo(60)
  })
  it('places the first resistor on any side of an empty loop and closes only its gap', () => {
    const empty = initialCircuit(true)
    expect(measure(empty, 9)).toMatchObject({ current: 0, resistance: Infinity })
    for (const site of wireSites(empty)) {
      const next = place(empty, site, 10, 'r2')
      expect(measure(next, 9).resistance).toBeCloseTo(10)
    }
  })
})

describe('order-independent connections', () => {
  it('can start with a branch across the battery without placing another part first', () => {
    const c = branch(initialCircuit(true), 'p', 'n', 22, 'r2')
    expect(parts(c)).toHaveLength(1)
    expect(measure(c, 9).resistance).toBeCloseTo(22)
  })
  it('preserves the same result for every ordering of two insertions and a spanning branch', () => {
    const operations = [
      (c: Circuit) => onWire(c, 'bottom', 20, 'r2'),
      (c: Circuit) => onWire(c, 'right', 30, 'r3', 720, 300),
      (c: Circuit) => branch(c, 'p', 'n', 40, 'r4'),
    ]
    for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
      const circuit = order.reduce((c, index) => operations[index](c), initialCircuit())
      expect(measure(circuit, 9).resistance).toBeCloseTo(24)
    }
  })
  it('creates branch endpoints on any wire before adding any extra resistors', () => {
    let c = initialCircuit()
    const first = splitWire(c, { kind: 'wire', edge: 'top-left', point: { x: 200, y: 100 } })
    c = first.circuit
    const second = splitWire(c, { kind: 'wire', edge: 'bottom', point: { x: 400, y: 520 } })
    c = second.circuit
    expect(parts(c)).toHaveLength(1)
    expect(measure(c, 9).resistance).toBeCloseTo(10)
    expect(measure(branch(c, first.node, second.node, 20, 'r2'), 9).resistance).toBeCloseTo(20 / 3)
    expect(measure(place(c, nearestWire(c, { x: 600, y: 520 })!, 10, 'r3'), 9).resistance).toBeCloseTo(20)
  })
  it('reuses existing wire endpoints without creating coincident junctions', () => {
    const c = initialCircuit()
    const result = splitWire(c, { kind: 'wire', edge: 'bottom', point: { x: 720, y: 520 } })
    expect(result.circuit).toBe(c)
    expect(result.node).toBe('br')
  })
  it('adds a branch across an entire built path, not only one resistor', () => {
    const c = onWire(initialCircuit(), 'bottom', 20, 'r2')
    const next = branch(c, 'p', 'n', 30, 'r3')
    expect(measure(next, 9).resistance).toBeCloseTo(15)
  })
  it('gives the same circuit when the branch is built before or after its series path', () => {
    const pathFirst = branch(onWire(initialCircuit(), 'bottom', 20, 'r2'), 'p', 'n', 30, 'r3')
    const branchFirst = onWire(branch(initialCircuit(), 'p', 'n', 30, 'r3'), 'bottom', 20, 'r2')
    const a = measure(pathFirst, 9), b = measure(branchFirst, 9)
    expect(a.resistance).toBeCloseTo(b.resistance)
    for (const part of a.components) {
      const other = b.components.find(r => r.id === part.id)!
      expect(part.current).toBeCloseTo(other.current!); expect(part.voltage).toBeCloseTo(other.voltage!)
    }
  })
  it('keeps connections fixed when another resistor splits an existing wire', () => {
    const c = branch(initialCircuit(), 'a', 'b', 20, 'r2')
    const next = onWire(c, 'bottom', 10, 'r3')
    expect(measure(next, 9).resistance).toBeCloseTo(10 + 20 / 3)
  })
  it('permits every distinct pair of existing junctions as a branch', () => {
    const c = initialCircuit()
    for (let a = 0; a < c.nodes.length; a++) for (let b = a + 1; b < c.nodes.length; b++) {
      const next = branch(c, c.nodes[a].id, c.nodes[b].id, 22, 'r2', 440, 300)
      expect(parts(next)).toHaveLength(2)
      expect(Number.isFinite(measure(next, 9).current)).toBe(true)
    }
  })
})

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

describe('removal and calculations', () => {
  it('reconnects a series path but removes a parallel branch without shorting it', () => {
    const series = onWire(initialCircuit(), 'bottom', 20, 'r2')
    expect(measure(remove(series, 'r2'), 9).resistance).toBeCloseTo(10)
    const parallel = branch(initialCircuit(), 'a', 'b', 20, 'r2')
    expect(measure(remove(parallel, 'r2'), 9).resistance).toBeCloseTo(10)
    expect(measure(remove(initialCircuit(), 'r1'), 9)).toMatchObject({ current: 0, resistance: Infinity, shorted: false })
  })
  it('can move a resistor to another side without duplicating it', () => {
    const c = onWire(initialCircuit(), 'bottom', 20, 'r2')
    const moved = onWire(remove(c, 'r2'), 'right', 20, 'r2', 720, 300)
    expect(parts(moved).map(r => r.id).sort()).toEqual(['r1', 'r2'])
    expect(measure(moved, 9).resistance).toBeCloseTo(30)
  })
  it('produces actual series/parallel reduction steps from the graph', () => {
    const c = onWire(branch(initialCircuit(), 'a', 'b', 20, 'r2'), 'bottom', 10, 'r3')
    const result = reductions(c, new Map(parts(c).map(r => [r.id, r.id.toUpperCase()])))
    expect(result.complete).toBe(true)
    expect(result.steps.map(s => s.kind)).toEqual(['parallel', 'series'])
    expect(result.steps.at(-1)!.result).toBeCloseTo(measure(c, 9).resistance)
  })
  it('keeps symbols and routes finite and inside the computed workbench', () => {
    const c = branch(initialCircuit(), 'p', 'n', 47, 'r2')
    const bounds = layout(c)
    for (const e of c.edges) for (const p of e.points) {
      expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true)
      expect(p.x).toBeLessThan(bounds.viewWidth); expect(p.y).toBeLessThan(bounds.viewHeight)
    }
    expect(nearestWire(c, { x: 400, y: 520 })?.kind).toBe('wire')
  })
  it('validates values and rejects self-connections', () => {
    for (const raw of ['0', '4.7', '100']) expect(resistanceValue(raw)).toBe(Number(raw))
    for (const raw of ['', ' ', '-1', '100.1', 'abc', 'Infinity']) expect(resistanceValue(raw)).toBeNull()
    expect(positiveValue('0')).toBeNull()
    expect(() => branch(initialCircuit(), 'a', 'a', 10, 'r2')).toThrow('different junctions')
  })
})
