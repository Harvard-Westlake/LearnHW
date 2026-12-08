export type Point = { x: number; y: number }
export type Junction = Point & { id: string }
export type Wire = { kind: 'wire'; id: string; from: string; to: string; points: Point[] }
export type Resistor = { kind: 'resistor'; id: string; from: string; to: string; points: Point[]; resistance: number; at: Point }
export type Edge = Wire | Resistor
export type Circuit = { nodes: Junction[]; edges: Edge[]; serial: number; positive: string; negative: string }
export type Target = { kind: 'wire'; edge: string; point: Point }
export type Reading = Resistor & { voltage: number | null; current: number | null }
export const LIMIT = 5
export const GRID = 20
export const BOARD_WIDTH = 880
export const BOARD_HEIGHT = 640
const snap = (v: number) => Math.round(v / GRID) * GRID
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function positiveValue(raw: string): number | null {
  const value = Number(raw)
  return raw.trim() && Number.isFinite(value) && value > 0 ? value : null
}
export function resistanceValue(raw: string): number | null {
  const value = Number(raw)
  return raw.trim() && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null
}
export function parts(circuit: Circuit): Resistor[] { return circuit.edges.filter((e): e is Resistor => e.kind === 'resistor') }

export function initialCircuit(empty = false): Circuit {
  const nodes: Junction[] = [{ id: 'p', x: 80, y: 240 }, { id: 'n', x: 80, y: 320 }]
  const edges: Edge[] = []
  if (!empty) {
    const a = { id: 'a', x: 320, y: 100 }, b = { id: 'b', x: 400, y: 100 }
    nodes.push(a, b)
    edges.push({ kind: 'resistor', id: 'r1', from: a.id, to: b.id, points: [a, b], resistance: 10, at: { x: 360, y: 100 } })
  }
  return { nodes, edges, serial: 10, positive: 'p', negative: 'n' }
}

export function project(point: Point, a: Point, b: Point): Point {
  const squared = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
  const t = squared ? Math.max(0, Math.min(1, ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / squared)) : 0
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }
}
function segments(edge: Edge) { return edge.points.slice(1).map((to, i) => ({ from: edge.points[i], to, index: i })) }
export function wireSites(circuit: Circuit) {
  return circuit.edges.filter(e => e.kind === 'wire').flatMap(edge => segments(edge).filter(s => distance(s.from, s.to) >= 20).map(s => ({
    kind: 'wire' as const, edge: edge.id, point: { x: (s.from.x + s.to.x) / 2, y: (s.from.y + s.to.y) / 2 },
  })))
}
export function nearestWire(circuit: Circuit, point: Point, tolerance = 22): Target | null {
  let best: Target | null = null
  let closest = tolerance
  for (const edge of circuit.edges) if (edge.kind === 'wire') for (const s of segments(edge)) {
    const at = project(point, s.from, s.to)
    const d = distance(at, point)
    if (d <= closest) { closest = d; best = { kind: 'wire', edge: edge.id, point: at } }
  }
  return best
}
export function position(part: Resistor) {
  const segment = segments(part).reduce((best, s) => distance(project(part.at, s.from, s.to), part.at) < distance(project(part.at, best.from, best.to), part.at) ? s : best)
  const angle = Math.atan2(segment.to.y - segment.from.y, segment.to.x - segment.from.x) * 180 / Math.PI
  return { ...part.at, angle, vertical: Math.abs(Math.sin(angle * Math.PI / 180)) > .5, length: Math.min(56, distance(segment.from, segment.to) * .7) }
}
function clone(circuit: Circuit): Circuit { return { ...circuit, nodes: [...circuit.nodes], edges: [...circuit.edges] } }
function newId(circuit: Circuit, prefix: string) { return `${prefix}${circuit.serial++}` }
function addNode(circuit: Circuit, point: Point) {
  const node = { ...point, id: newId(circuit, 'j') }
  circuit.nodes.push(node)
  return node.id
}
function addWire(circuit: Circuit, from: string, to: string, points: Point[]) {
  const unique = points.filter((p, i) => i === 0 || distance(p, points[i - 1]) > .001)
  if (from !== to && unique.length > 1) circuit.edges.push({ kind: 'wire', id: newId(circuit, 'w'), from, to, points: unique })
}
function withinBoard(p: Point) {
  return Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 20 && p.x <= BOARD_WIDTH - 20 && p.y >= 20 && p.y <= BOARD_HEIGHT - 20
}
export function anchorAt(circuit: Circuit, point: Point): Point {
  const node = circuit.nodes.reduce<Junction | null>((best, n) => distance(n, point) <= 18 && (!best || distance(n, point) < distance(best, point)) ? n : best, null)
  if (node) return { x: node.x, y: node.y }
  const wire = nearestWire(circuit, point, 14)
  if (wire) return wire.point
  return { x: Math.max(20, Math.min(BOARD_WIDTH - 20, snap(point.x))), y: Math.max(20, Math.min(BOARD_HEIGHT - 20, snap(point.y))) }
}

function crossesBox(a: Point, b: Point, halfX: number, halfY: number) {
  let low = 0, high = 1
  for (const axis of ['x', 'y'] as const) {
    const half = axis === 'x' ? halfX : halfY
    const delta = b[axis] - a[axis]
    if (Math.abs(delta) < 1e-9) { if (Math.abs(a[axis]) >= half) return false; continue }
    const first = (-half - a[axis]) / delta, second = (half - a[axis]) / delta
    low = Math.max(low, Math.min(first, second)); high = Math.min(high, Math.max(first, second))
    if (low >= high) return false
  }
  return high > 0 && low < 1
}
function crossesBody(circuit: Circuit, a: Point, b: Point, except?: string) {
  if (crossesBox({ x: a.x - 80, y: a.y - 280 }, { x: b.x - 80, y: b.y - 280 }, 31, 25)) return true
  return parts(circuit).some(part => {
    if (part.id === except) return false
    const p = position(part), angle = -p.angle * Math.PI / 180
    const local = (point: Point) => ({ x: (point.x - p.x) * Math.cos(angle) - (point.y - p.y) * Math.sin(angle), y: (point.x - p.x) * Math.sin(angle) + (point.y - p.y) * Math.cos(angle) })
    return crossesBox(local(a), local(b), p.length / 2 + 1, 16)
  })
}

// A wire endpoint makes an explicit junction at its position. Intermediate
// crossings remain unconnected unless a labeled junction already exists there.
function junctionAt(circuit: Circuit, point: Point): string {
  const coincident = circuit.nodes.filter(n => distance(n, point) < .01)
  const id = coincident[0]?.id ?? addNode(circuit, point)
  if (coincident.length > 1) {
    const aliases = new Set(coincident.slice(1).map(n => n.id))
    circuit.edges = circuit.edges.map(e => ({ ...e, from: aliases.has(e.from) ? id : e.from, to: aliases.has(e.to) ? id : e.to }))
    circuit.nodes = circuit.nodes.filter(n => !aliases.has(n.id))
  }
  for (const edge of [...circuit.edges]) {
    if (edge.kind !== 'wire') continue
    const segment = segments(edge).find(s => distance(project(point, s.from, s.to), point) < .01)
    if (!segment) continue
    if (edge.from === id || edge.to === id) continue
    circuit.edges = circuit.edges.filter(e => e.id !== edge.id)
    addWire(circuit, edge.from, id, [...edge.points.slice(0, segment.index + 1), point])
    addWire(circuit, id, edge.to, [point, ...edge.points.slice(segment.index + 1)])
  }
  return id
}
export function drawWire(circuit: Circuit, start: Point, end: Point): Circuit {
  if (!withinBoard(start) || !withinBoard(end)) throw new Error('Keep both wire endpoints inside the workbench.')
  if (distance(start, end) < 8) throw new Error('Choose a different endpoint for the wire.')
  if (crossesBody(circuit, start, end)) throw new Error('That line crosses a component. Choose a corner and draw another straight segment around it.')
  const next = clone(circuit)
  junctionAt(next, start); junctionAt(next, end)
  const intermediate = next.nodes.filter(n => distance(project(n, start, end), n) < .01).map(({ x, y }) => ({ x, y }))
  for (const point of intermediate) junctionAt(next, point)
  const along = next.nodes.filter(n => distance(project(n, start, end), n) < .01)
    .sort((a, b) => distance(start, a) - distance(start, b))
  for (let i = 1; i < along.length; i++) {
    const a = along[i - 1], b = along[i]
    if (!next.edges.some(e => e.kind === 'wire' && ((e.from === a.id && e.to === b.id) || (e.from === b.id && e.to === a.id)))) addWire(next, a.id, b.id, [a, b])
  }
  return next
}

export function place(circuit: Circuit, target: Target, resistance: number, id: string): Circuit {
  if (resistanceValue(String(resistance)) === null) throw new Error('Enter a resistance from 0 to 100 Ω.')
  if (parts(circuit).length >= LIMIT) throw new Error('Remove a resistor before adding another; this workbench holds five.')
  const edge = circuit.edges.find(e => e.id === target.edge && e.kind === 'wire')
  if (!edge) throw new Error('Draw a wire first, then insert a resistor on it.')
  const next = clone(circuit)
  const segment = segments(edge).reduce((best, s) => distance(project(target.point, s.from, s.to), target.point) < distance(project(target.point, best.from, best.to), target.point) ? s : best)
  const length = distance(segment.from, segment.to)
  const dx = (segment.to.x - segment.from.x) / length, dy = (segment.to.y - segment.from.y) / length
  const projected = project(target.point, segment.from, segment.to)
  const along = length < 120 ? length / 2 : Math.max(40, Math.min(length - 40, snap(distance(segment.from, projected))))
  const at = { x: segment.from.x + dx * along, y: segment.from.y + dy * along }
  const half = length < 120 ? length / 2 : 40
  const a = { x: at.x - dx * half, y: at.y - dy * half }, b = { x: at.x + dx * half, y: at.y + dy * half }
  if (!withinBoard(a) || !withinBoard(b)) throw new Error('Choose a wire location inside the workbench.')
  if (crossesBody(circuit, a, b)) throw new Error('Choose a wire location clear of the other components.')
  const from = distance(a, edge.points[0]) < .01 ? edge.from : addNode(next, a)
  const to = distance(b, edge.points[edge.points.length - 1]) < .01 ? edge.to : addNode(next, b)
  next.edges = next.edges.filter(e => e.id !== edge.id)
  addWire(next, edge.from, from, [...edge.points.slice(0, segment.index + 1), a])
  addWire(next, to, edge.to, [b, ...edge.points.slice(segment.index + 1)])
  next.edges.push({ kind: 'resistor', id, resistance, from, to, points: [a, b], at })
  return next
}

export function remove(circuit: Circuit, id: string): Circuit {
  const next = clone(circuit)
  next.edges = next.edges.filter(e => e.id !== id)
  next.nodes = next.nodes.filter(n => n.id === next.positive || n.id === next.negative || next.edges.some(e => e.from === n.id || e.to === n.id))
  return next
}
export function addResistor(circuit: Circuit, point: Point, resistance: number, id: string): Circuit {
  if (resistanceValue(String(resistance)) === null) throw new Error('Enter a resistance from 0 to 100 Ω.')
  if (parts(circuit).length >= LIMIT) throw new Error('Remove a resistor before adding another; this workbench holds five.')
  const at = { x: snap(point.x), y: snap(point.y) }
  const a = { x: at.x - 40, y: at.y }, b = { x: at.x + 40, y: at.y }
  if (!withinBoard(a) || !withinBoard(b)) throw new Error('Keep the whole resistor inside the workbench.')
  if (crossesBody(circuit, a, b) || parts(circuit).some(r => distance(r.at, at) < 72)) throw new Error('Choose an open position away from the battery and other resistors.')
  const next = clone(circuit)
  const from = addNode(next, a), to = addNode(next, b)
  next.edges.push({ kind: 'resistor', id, from, to, points: [a, b], at, resistance })
  return next
}
export function relocate(circuit: Circuit, id: string, point: Point): Circuit {
  const part = parts(circuit).find(r => r.id === id)
  if (!part) return circuit
  const at = { x: snap(point.x), y: snap(point.y) }
  const p = position(part), angle = p.angle * Math.PI / 180
  const a = { x: at.x - 40 * Math.cos(angle), y: at.y - 40 * Math.sin(angle) }
  const b = { x: at.x + 40 * Math.cos(angle), y: at.y + 40 * Math.sin(angle) }
  if (!withinBoard(a) || !withinBoard(b)) throw new Error('Keep the whole resistor inside the workbench.')
  if (crossesBody(circuit, a, b, id)) throw new Error('Choose a position away from the other components.')
  const next = remove(circuit, id)
  // Never draw or stretch wires when moving a part. Direct terminal contact
  // at its new position is a junction, just like a manually drawn endpoint.
  const from = junctionAt(next, a), to = junctionAt(next, b)
  next.edges.push({ ...part, from, to, at, points: [a, b] })
  return next
}

function roots(circuit: Circuit, includeZero: boolean) {
  const parent = new Map(circuit.nodes.map(n => [n.id, n.id]))
  function root(id: string): string { const p = parent.get(id)!; if (p !== id) parent.set(id, root(p)); return parent.get(id)! }
  for (const edge of circuit.edges) if (edge.kind === 'wire' || (includeZero && edge.kind === 'resistor' && edge.resistance === 0)) parent.set(root(edge.from), root(edge.to))
  return root
}

/** Physical loose ends and one actual zero-ohm path across the battery. */
export function diagnose(circuit: Circuit) {
  const degrees = new Map(circuit.nodes.map(n => [n.id, 0]))
  for (const edge of circuit.edges) for (const node of [edge.from, edge.to]) degrees.set(node, (degrees.get(node) ?? 0) + 1)
  for (const node of [circuit.positive, circuit.negative]) degrees.set(node, (degrees.get(node) ?? 0) + 1)
  const openNodes = new Set([...degrees].filter(([, degree]) => degree <= 1).map(([node]) => node))
  const connected = new Set([circuit.positive]), allPending = [circuit.positive]
  for (let i = 0; i < allPending.length; i++) for (const edge of circuit.edges) {
    const other = edge.from === allPending[i] ? edge.to : edge.to === allPending[i] ? edge.from : null
    if (other && !connected.has(other)) { connected.add(other); allPending.push(other) }
  }
  if (!connected.has(circuit.negative)) { openNodes.add(circuit.positive); openNodes.add(circuit.negative) }
  const previous = new Map<string, { node: string; edge: string }>()
  const visited = new Set([circuit.positive]), queue = [circuit.positive]
  for (let i = 0; i < queue.length && !visited.has(circuit.negative); i++) {
    for (const edge of circuit.edges) {
      if (!(edge.kind === 'wire' || edge.resistance === 0)) continue
      const other = edge.from === queue[i] ? edge.to : edge.to === queue[i] ? edge.from : null
      if (!other || visited.has(other)) continue
      visited.add(other); previous.set(other, { node: queue[i], edge: edge.id }); queue.push(other)
    }
  }
  const shortEdges = new Set<string>(), shortNodes = new Set<string>()
  if (visited.has(circuit.negative)) {
    let node = circuit.negative
    shortNodes.add(node)
    while (node !== circuit.positive) {
      const entry = previous.get(node)!
      shortEdges.add(entry.edge); node = entry.node; shortNodes.add(node)
    }
  }
  return { openNodes, shortEdges, shortNodes }
}

function solve(matrix: number[][], rhs: number[]): number[] | null {
  const a = matrix.map((row, i) => [...row, rhs[i]])
  for (let col = 0; col < a.length; col++) {
    let pivot = col
    for (let i = col + 1; i < a.length; i++) if (Math.abs(a[i][col]) > Math.abs(a[pivot][col])) pivot = i
    if (a[pivot][col] === 0) return null
    ;[a[pivot], a[col]] = [a[col], a[pivot]]
    const divisor = a[col][col]
    for (let j = col; j <= a.length; j++) a[col][j] /= divisor
    for (let i = 0; i < a.length; i++) if (i !== col) {
      const factor = a[i][col]
      for (let j = col; j <= a.length; j++) a[i][j] -= factor * a[col][j]
    }
  }
  return a.map(row => row[a.length])
}
export function measure(circuit: Circuit, voltage: number) {
  const resistors = parts(circuit), root = roots(circuit, true)
  const positive = root(circuit.positive), negative = root(circuit.negative)
  if (positive === negative) return { resistance: 0, current: Infinity, shorted: true, components: resistors.map(r => ({ ...r, voltage: null, current: null } as Reading)) }
  const adjacency = new Map<string, Set<string>>()
  for (const part of resistors) if (part.resistance > 0) {
    const a = root(part.from), b = root(part.to)
    if (!adjacency.has(a)) adjacency.set(a, new Set())
    if (!adjacency.has(b)) adjacency.set(b, new Set())
    adjacency.get(a)!.add(b); adjacency.get(b)!.add(a)
  }
  const active = new Set<string>([positive]), pending = [positive]
  for (let i = 0; i < pending.length; i++) for (const other of adjacency.get(pending[i]) ?? []) if (!active.has(other)) { active.add(other); pending.push(other) }
  if (!active.has(negative)) return { resistance: Infinity, current: 0, shorted: false, components: resistors.map(r => ({ ...r, voltage: 0, current: 0 } as Reading)) }
  const unknown = [...active].filter(n => n !== positive && n !== negative)
  const indices = new Map(unknown.map((node, i) => [node, i]))
  const matrix = unknown.map(() => unknown.map(() => 0)), rhs = unknown.map(() => 0)
  const scale = Math.min(...resistors.filter(r => r.resistance > 0).map(r => r.resistance))
  for (const part of resistors) if (part.resistance > 0) {
    const a = root(part.from), b = root(part.to), g = scale / part.resistance
    if (a === b || !active.has(a)) continue
    for (const [node, other] of [[a, b], [b, a]]) {
      const i = indices.get(node)
      if (i === undefined) continue
      matrix[i][i] += g
      const j = indices.get(other)
      if (j !== undefined) matrix[i][j] -= g
      else rhs[i] += g * (other === positive ? voltage : 0)
    }
  }
  const solution = solve(matrix, rhs)
  const potential = (node: string) => {
    const net = root(node)
    return net === positive ? voltage : net === negative ? 0 : solution?.[indices.get(net) ?? -1] ?? 0
  }
  let current = 0
  const incoming = new Map(circuit.nodes.map(n => [n.id, 0]))
  for (const part of resistors) if (part.resistance > 0) {
    const signed = (potential(part.from) - potential(part.to)) / part.resistance
    if (root(part.from) === positive) current += signed
    if (root(part.to) === positive) current -= signed
    incoming.set(part.from, incoming.get(part.from)! - signed)
    incoming.set(part.to, incoming.get(part.to)! + signed)
  }
  incoming.set(circuit.positive, incoming.get(circuit.positive)! + current)
  incoming.set(circuit.negative, incoming.get(circuit.negative)! - current)
  const components: Reading[] = resistors.map(part => {
    const drop = Math.abs(potential(part.from) - potential(part.to))
    if (part.resistance > 0) return { ...part, voltage: drop, current: drop / part.resistance }
    // A zero-ohm bridge has a unique current from KCL. In a loop of ideal
    // conductors its current cannot be determined uniquely.
    const reachable = new Set([part.from]), queue = [part.from]
    for (let i = 0; i < queue.length; i++) for (const edge of circuit.edges) {
      if (edge.id === part.id || !(edge.kind === 'wire' || (edge.kind === 'resistor' && edge.resistance === 0))) continue
      const other = edge.from === queue[i] ? edge.to : edge.to === queue[i] ? edge.from : null
      if (other && !reachable.has(other)) { reachable.add(other); queue.push(other) }
    }
    return { ...part, voltage: 0, current: reachable.has(part.to) ? null : Math.abs([...reachable].reduce((sum, id) => sum + (incoming.get(id) ?? 0), 0)) }
  })
  return { resistance: current > 0 ? voltage / current : Infinity, current, shorted: false, components }
}


export function layout() { return { viewWidth: BOARD_WIDTH, viewHeight: BOARD_HEIGHT } }

export function format(value: number | null): string {
  if (value === null) return 'Indeterminate'
  if (value === Infinity) return '∞'
  if (!Number.isFinite(value)) return 'Out of range'
  if (value !== 0 && (Math.abs(value) < .001 || Math.abs(value) >= 1e6)) return value.toExponential(2)
  return Number(value.toPrecision(4)).toString()
}

export type Reduction = { kind: 'series' | 'parallel'; labels: string[]; values: number[]; result: number; label: string }
export function reductions(circuit: Circuit, names: Map<string, string>) {
  const root = roots(circuit, false)
  let edges = parts(circuit).map(r => ({ from: root(r.from), to: root(r.to), value: r.resistance, label: names.get(r.id)! })).filter(e => e.from !== e.to)
  const steps: Reduction[] = []
  for (let pass = 0; pass < LIMIT * 2; pass++) {
    const groups = new Map<string, typeof edges>()
    for (const edge of edges) {
      const key = [edge.from, edge.to].sort().join('|')
      groups.set(key, [...(groups.get(key) ?? []), edge])
    }
    const parallel = [...groups.values()].find(group => group.length > 1)
    let group = parallel
    let kind: 'series' | 'parallel' = 'parallel'
    if (!group) {
      kind = 'series'
      for (const node of new Set(edges.flatMap(e => [e.from, e.to]))) {
        if (node === root(circuit.positive) || node === root(circuit.negative)) continue
        const incident = edges.filter(e => e.from === node || e.to === node)
        if (incident.length === 2) { group = incident; break }
      }
    }
    if (!group) break
    const values = group.map(e => e.value)
    const minimum = Math.min(...values)
    const result = kind === 'series' ? values.reduce((sum, value) => sum + value, 0) : minimum === 0 ? 0 : minimum / values.reduce((sum, value) => sum + minimum / value, 0)
    const label = `G${steps.length + 1}`
    steps.push({ kind, labels: group.map(e => e.label), values, result, label })
    let from = group[0].from, to = group[0].to
    if (kind === 'series') {
      const counts = new Map<string, number>()
      for (const edge of group) for (const node of [edge.from, edge.to]) counts.set(node, (counts.get(node) ?? 0) + 1)
      ;[from, to] = [...counts].filter(([, count]) => count === 1).map(([node]) => node)
    }
    edges = edges.filter(e => !group!.includes(e))
    edges.push({ from, to, value: result, label })
  }
  return { steps, complete: edges.length === 1 && new Set([edges[0].from, edges[0].to]).has(root(circuit.positive)) && new Set([edges[0].from, edges[0].to]).has(root(circuit.negative)) }
}
