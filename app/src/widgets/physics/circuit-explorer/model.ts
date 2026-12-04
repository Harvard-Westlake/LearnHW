export type Point = { x: number; y: number }
export type Junction = Point & { id: string }
export type Wire = { kind: 'wire' | 'gap'; id: string; from: string; to: string; points: Point[] }
export type Resistor = { kind: 'resistor'; id: string; from: string; to: string; points: Point[]; resistance: number; at: Point }
export type Edge = Wire | Resistor
export type Circuit = { nodes: Junction[]; edges: Edge[]; serial: number; positive: string; negative: string }
export type Target = { kind: 'wire'; edge: string; point: Point } | { kind: 'branch'; from: string; to: string; point: Point }
export type Reading = Resistor & { voltage: number | null; current: number | null }
export const LIMIT = 5
export const GRID = 20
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
  const nodes: Junction[] = [
    { id: 'p', x: 80, y: 240 }, { id: 'n', x: 80, y: 320 },
    { id: 'tl', x: 80, y: 100 }, { id: 'a', x: 320, y: 100 }, { id: 'b', x: 400, y: 100 },
    { id: 'tr', x: 720, y: 100 }, { id: 'br', x: 720, y: 520 }, { id: 'bl', x: 80, y: 520 },
  ]
  const connect = (id: string, from: string, to: string): Wire => ({ kind: 'wire', id, from, to, points: [nodes.find(n => n.id === from)!, nodes.find(n => n.id === to)!] })
  const edges: Edge[] = [connect('left-top', 'p', 'tl'), connect('top-left', 'tl', 'a'), connect('top-right', 'b', 'tr'), connect('right', 'tr', 'br'), connect('bottom', 'br', 'bl'), connect('left-bottom', 'bl', 'n')]
  edges.push(empty ? { ...connect('opening', 'a', 'b'), kind: 'gap' } : { ...connect('r1', 'a', 'b'), kind: 'resistor', resistance: 10, at: { x: 360, y: 100 } })
  return { nodes, edges, serial: 10, positive: 'p', negative: 'n' }
}

export function project(point: Point, a: Point, b: Point): Point {
  const squared = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
  const t = squared ? Math.max(0, Math.min(1, ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / squared)) : 0
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }
}
function segments(edge: Edge) { return edge.points.slice(1).map((to, i) => ({ from: edge.points[i], to, index: i })) }
export function wireSites(circuit: Circuit) {
  return circuit.edges.filter(e => e.kind !== 'resistor').flatMap(edge => segments(edge).filter(s => distance(s.from, s.to) >= 20).map(s => ({
    kind: 'wire' as const, edge: edge.id, point: { x: (s.from.x + s.to.x) / 2, y: (s.from.y + s.to.y) / 2 },
  })))
}
export function nearestWire(circuit: Circuit, point: Point): Target | null {
  let best: Target | null = null
  let closest = Infinity
  for (const edge of circuit.edges) if (edge.kind !== 'resistor') for (const s of segments(edge)) {
    const at = project(point, s.from, s.to)
    const d = distance(at, point)
    if (d < closest) { closest = d; best = { kind: 'wire', edge: edge.id, point: at } }
  }
  return best
}
export function position(part: Resistor) {
  const segment = segments(part).reduce((best, s) => distance(project(part.at, s.from, s.to), part.at) < distance(project(part.at, best.from, best.to), part.at) ? s : best)
  return { ...part.at, vertical: segment.from.x === segment.to.x, length: Math.min(56, distance(segment.from, segment.to) * .7) }
}

function clone(circuit: Circuit): Circuit { return { ...circuit, nodes: [...circuit.nodes], edges: [...circuit.edges] } }
function newId(circuit: Circuit, prefix: string) { return `${prefix}${circuit.serial++}` }
function addNode(circuit: Circuit, point: Point) {
  const node = { ...point, id: newId(circuit, 'j') }
  circuit.nodes.push(node)
  return node.id
}
function cleanPoints(points: Point[]) {
  const result: Point[] = []
  for (const p of points) {
    if (result.length && distance(result[result.length - 1], p) < .01) continue
    while (result.length > 1) {
      const a = result[result.length - 2], b = result[result.length - 1]
      if ((a.x === b.x && b.x === p.x) || (a.y === b.y && b.y === p.y)) result.pop()
      else break
    }
    result.push(p)
  }
  return result
}
function addWire(circuit: Circuit, from: string, to: string, points: Point[]) {
  if (from !== to) circuit.edges.push({ kind: 'wire', id: newId(circuit, 'w'), from, to, points: cleanPoints(points) })
}

// Junction creation is separate from adding a resistor, so branches never
// require another component to be placed first just to expose an endpoint.
export function splitWire(circuit: Circuit, target: Extract<Target, { kind: 'wire' }>) {
  const edge = circuit.edges.find(e => e.id === target.edge && e.kind === 'wire')
  if (!edge) throw new Error('Choose a solid wire to add a junction.')
  const segment = segments(edge).reduce((best, s) => distance(project(target.point, s.from, s.to), target.point) < distance(project(target.point, best.from, best.to), target.point) ? s : best)
  const length = distance(segment.from, segment.to)
  const along = Math.max(0, Math.min(length, snap(distance(segment.from, project(target.point, segment.from, segment.to)))))
  const point = { x: segment.from.x + (segment.to.x - segment.from.x) * along / length, y: segment.from.y + (segment.to.y - segment.from.y) * along / length }
  if (distance(point, edge.points[0]) < .01) return { circuit, node: edge.from }
  if (distance(point, edge.points[edge.points.length - 1]) < .01) return { circuit, node: edge.to }
  const next = clone(circuit)
  const node = addNode(next, point)
  next.edges = next.edges.filter(e => e.id !== edge.id)
  addWire(next, edge.from, node, [...edge.points.slice(0, segment.index + 1), point])
  addWire(next, node, edge.to, [point, ...edge.points.slice(segment.index + 1)])
  return { circuit: next, node }
}

// Orthogonal routing prefers free lanes. Crossings do not create electrical
// junctions; only an edge's explicitly named endpoints connect it to the graph.
function route(circuit: Circuit, from: Point, to: Point): Point[] {
  const maxX = Math.max(880, ...circuit.nodes.map(n => n.x)) + 160
  const maxY = Math.max(620, ...circuit.nodes.map(n => n.y)) + 160
  const key = (p: Point) => `${p.x},${p.y}`
  const goal = key(to), start = key(from)
  const nodes = new Set(circuit.nodes.filter(n => distance(n, from) > 1 && distance(n, to) > 1).map(key))
  const bodies = parts(circuit).map(position)
  const links = circuit.edges.flatMap(segments)
  const seen = new Map<string, number>([[start, 0]])
  const parent = new Map<string, string>()
  const open = [{ point: from, cost: 0, score: distance(from, to) / GRID }]
  while (open.length) {
    open.sort((a, b) => b.score - a.score)
    const item = open.pop()!
    const id = key(item.point)
    if (item.cost !== seen.get(id)) continue
    if (id === goal) {
      const path: Point[] = [to]
      let cursor = goal
      while (cursor !== start) { cursor = parent.get(cursor)!; const [x, y] = cursor.split(',').map(Number); path.push({ x, y }) }
      return cleanPoints(path.reverse())
    }
    for (const [dx, dy] of [[GRID, 0], [-GRID, 0], [0, GRID], [0, -GRID]]) {
      const p = { x: item.point.x + dx, y: item.point.y + dy }
      const pid = key(p)
      if (p.x < 20 || p.y < 20 || p.x > maxX || p.y > maxY || (nodes.has(pid) && pid !== goal)) continue
      const middle = { x: (p.x + item.point.x) / 2, y: (p.y + item.point.y) / 2 }
      if (Math.abs(middle.x - 80) < 36 && Math.abs(middle.y - 280) < 36) continue
      if (bodies.some(b => Math.abs(middle.x - b.x) < (b.vertical ? 20 : b.length / 2 + 4) && Math.abs(middle.y - b.y) < (b.vertical ? b.length / 2 + 4 : 20))) continue
      const overlaps = links.filter(s => distance(project(middle, s.from, s.to), middle) < 1).length
      const cost = item.cost + 1 + overlaps * 30
      if (cost >= (seen.get(pid) ?? Infinity)) continue
      seen.set(pid, cost); parent.set(pid, id)
      open.push({ point: p, cost, score: cost + (Math.abs(p.x - to.x) + Math.abs(p.y - to.y)) / GRID })
    }
  }
  throw new Error('There is no clear route at that spot. Choose another position for the component.')
}

export function place(circuit: Circuit, target: Target, resistance: number, id: string): Circuit {
  if (resistanceValue(String(resistance)) === null) throw new Error('Enter a resistance from 0 to 100 Ω.')
  if (parts(circuit).length >= LIMIT) throw new Error('Remove a resistor before adding another; this workbench holds five.')
  const next = clone(circuit)
  if (target.kind === 'wire') {
    const edge = next.edges.find(e => e.id === target.edge && e.kind !== 'resistor')
    if (!edge) throw new Error('Choose an available wire location.')
    const segment = segments(edge).reduce((best, s) => distance(project(target.point, s.from, s.to), target.point) < distance(project(target.point, best.from, best.to), target.point) ? s : best)
    next.edges = next.edges.filter(e => e.id !== edge.id)
    const length = distance(segment.from, segment.to)
    const dx = (segment.to.x - segment.from.x) / length, dy = (segment.to.y - segment.from.y) / length
    const projected = project(target.point, segment.from, segment.to)
    const along = length < 120 ? length / 2 : Math.max(40, Math.min(length - 40, snap(distance(segment.from, projected))))
    const at = { x: segment.from.x + dx * along, y: segment.from.y + dy * along }
    const half = length < 120 ? length / 2 : 40
    const a = { x: at.x - dx * half, y: at.y - dy * half }, b = { x: at.x + dx * half, y: at.y + dy * half }
    // Preserve all unoccupied leads, even when the chosen segment is short.
    const from = distance(a, edge.points[0]) < .01 ? edge.from : addNode(next, a)
    const to = distance(b, edge.points[edge.points.length - 1]) < .01 ? edge.to : addNode(next, b)
    addWire(next, edge.from, from, [...edge.points.slice(0, segment.index + 1), a])
    addWire(next, to, edge.to, [b, ...edge.points.slice(segment.index + 1)])
    next.edges.push({ kind: 'resistor', id, resistance, from, to, points: [a, b], at })
    // The first resistor can be put on any side of an otherwise open loop.
    if (!parts(circuit).length) next.edges = next.edges.map(e => e.kind === 'gap' ? { ...e, kind: 'wire' } : e)
  } else {
    const from = next.nodes.find(n => n.id === target.from), to = next.nodes.find(n => n.id === target.to)
    if (!from || !to || from.id === to.id) throw new Error('Choose two different junctions.')
    let at = { x: Math.max(140, snap(target.point.x)), y: Math.max(60, snap(target.point.y)) }
    const existing = parts(circuit).map(position)
    // Keep the new symbol away from existing components and junctions.
    let attempts = 0
    while ((at.x < 180 && Math.abs(at.y - 280) < 70) || existing.some(p => Math.abs(p.x - at.x) < 110 && Math.abs(p.y - at.y) < 75) || next.nodes.some(p => Math.abs(p.x - at.x) < 65 && Math.abs(p.y - at.y) < 30)) {
      at = { ...at, y: at.y + 80 }
      if (++attempts > 30) throw new Error('Choose a clearer position for the branch.')
    }
    const a = { x: at.x - 40, y: at.y }, b = { x: at.x + 40, y: at.y }
    const left = addNode(next, a), right = addNode(next, b)
    next.edges.push({ kind: 'resistor', id, resistance, from: left, to: right, points: [a, b], at })
    addWire(next, from.id, left, route(next, from, a))
    addWire(next, right, to.id, route(next, b, to))
  }
  return next
}

function roots(circuit: Circuit, includeZero: boolean) {
  const parent = new Map(circuit.nodes.map(n => [n.id, n.id]))
  function root(id: string): string { const p = parent.get(id)!; if (p !== id) parent.set(id, root(p)); return parent.get(id)! }
  for (const edge of circuit.edges) if (edge.kind === 'wire' || (includeZero && edge.kind === 'resistor' && edge.resistance === 0)) parent.set(root(edge.from), root(edge.to))
  return root
}
export function remove(circuit: Circuit, id: string): Circuit {
  const part = parts(circuit).find(p => p.id === id)
  if (!part) return circuit
  if (parts(circuit).length === 1) return initialCircuit(true)
  const next = clone(circuit), root = roots(circuit, false)
  const degrees = new Map<string, number>()
  const bump = (node: string) => degrees.set(root(node), (degrees.get(root(node)) ?? 0) + 1)
  for (const r of parts(circuit)) { bump(r.from); bump(r.to) }
  bump(circuit.positive); bump(circuit.negative)
  const bypass = root(part.from) !== root(part.to) && (degrees.get(root(part.from)) === 2 || degrees.get(root(part.to)) === 2)
  next.edges = next.edges.filter(e => e.id !== id)
  if (bypass) next.edges.push({ ...part, kind: 'wire', id: newId(next, 'w') })
  // Remove empty branch leads, while keeping the battery and installed parts.
  let changed = true
  while (changed) {
    changed = false
    for (const node of next.nodes) {
      if (node.id === next.positive || node.id === next.negative) continue
      const incident = next.edges.filter(e => e.from === node.id || e.to === node.id)
      if (incident.length === 1 && incident[0].kind === 'wire') { next.edges = next.edges.filter(e => e.id !== incident[0].id); changed = true }
    }
  }
  next.nodes = next.nodes.filter(n => n.id === next.positive || n.id === next.negative || next.edges.some(e => e.from === n.id || e.to === n.id))
  return next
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

export function layout(circuit: Circuit) {
  return {
    viewWidth: Math.max(880, ...circuit.nodes.map(n => n.x + 100), ...circuit.edges.flatMap(e => e.points.map(p => p.x + 100))),
    viewHeight: Math.max(640, ...circuit.nodes.map(n => n.y + 100), ...circuit.edges.flatMap(e => e.points.map(p => p.y + 100))),
  }
}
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
