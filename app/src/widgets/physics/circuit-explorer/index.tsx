import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { Tex } from '../../../components/tex'
import { MetricsDisplay, WidgetShell } from '../../../components/widget'
import { BOARD_HEIGHT, BOARD_WIDTH, GRID, LIMIT, anchorAt, drawWire, format as f, initialCircuit, measure, nearestWire, parts, place, position, positiveValue, reductions, relocate, remove, resistanceValue, wireSites, type Circuit, type Point, type Resistor, type Target } from './model'
import './style.css'

const PRESETS = [1, 4.7, 10, 22, 47, 100]
type Payload = { kind: 'new'; resistance: number } | { kind: 'move'; id: string }
type Drag = { payload: Payload; start: Point; point: Point; moved: boolean }
type WireGesture = { start: Point; clientStart: Point; moved: boolean; completing: boolean }
function mathNumber(value: number | null): string {
  if (value === null) return '\\text{indeterminate}'
  if (value === Infinity) return '\\infty'
  return f(value).replace(/e([+-]?\d+)/, (_, power: string) => `\\times 10^{${Number(power)}}`)
}
const symbol = (name: string) => `${name[0]}_{${name.slice(1)}}`

function Calculations({ circuit, voltage, names }: { circuit: Circuit; voltage: number; names: Map<string, string> }) {
  const result = measure(circuit, voltage)
  const simplified = reductions(circuit, names)
  return <details className="panel ce-calculations" open><summary>How the circuit is calculated</summary>
    <div className="ce-calculation-body">
      <div className="ce-calculation-summary"><div><span className="eyebrow">Equivalent resistance</span><Tex display tex={`R_{\\mathrm{eq}} = ${mathNumber(result.resistance)}\\,\\Omega`} /></div>
        <div><span className="eyebrow">Battery current</span><Tex display tex={result.shorted ? 'I_{\\mathrm{total}}:\\;\\text{no finite solution}' : `I_{\\mathrm{total}} = ${mathNumber(result.current)}\\,\\mathrm{A}`} /></div></div>
      {result.shorted ? <p className="ce-error">A zero-ohm path joins the battery terminals. The ideal-battery model has no finite current solution.</p> : result.current === 0 ? <p>The circuit is open. There is no complete conducting path between the battery terminals.</p> : <>
        {simplified.steps.length > 0 && <section><h3 className="h5">Combine connected groups</h3><p className="muted">Reduce each group from the inside out. G labels identify intermediate groups.</p>
          <div className="ce-reduction-list">{simplified.steps.map(step => {
            const label = `R_{${symbol(step.label)}}`
            const namesTex = step.labels.map(name => name.startsWith('R') ? symbol(name) : `R_{${symbol(name)}}`)
            const expression = step.kind === 'series' ? namesTex.join(' + ') : `\\left(${namesTex.map(name => `\\frac{1}{${name}}`).join(' + ')}\\right)^{-1}`
            const substituted = step.kind === 'series' ? step.values.map(mathNumber).join(' + ') : `\\left(${step.values.map(value => `\\frac{1}{${mathNumber(value)}}`).join(' + ')}\\right)^{-1}`
            return <article className="ce-reduction" key={step.label}><div><strong>{step.label}</strong><span className="ce-group-kind">{step.kind === 'series' ? 'Series path' : 'Parallel branches'}</span></div>
              {step.kind === 'parallel' && step.values.includes(0) ? <><p>A 0 Ω branch bypasses the other branches in this group.</p><Tex display tex={`${label} = 0\\,\\Omega`} /></> : <><Tex display tex={`${label} = ${expression}`} /><Tex display tex={`= ${substituted} = ${mathNumber(step.result)}\\,\\Omega`} /></>}
            </article>
          })}</div>
        </section>}
        {!simplified.complete && <div className="ce-method-note"><h3 className="h5">Junction method</h3><p>This circuit has connections across groups. Solve the junction voltages using Kirchhoff’s current law, then add the currents leaving the battery.</p><Tex display tex={'\\sum_j \\frac{V_i-V_j}{R_{ij}}=0'} /></div>}
        <section className="ce-ohms-law"><h3 className="h5">Apply Ohm’s law to the whole circuit</h3><Tex display tex={`I_{\\mathrm{total}} = \\frac{V_{\\mathrm{battery}}}{R_{\\mathrm{eq}}} = \\frac{${mathNumber(voltage)}\\,\\mathrm{V}}{${mathNumber(result.resistance)}\\,\\Omega} = ${mathNumber(result.current)}\\,\\mathrm{A}`} /></section>
      </>}
      {result.components.length > 0 && <section><h3 className="h5">Component measurements</h3><div className="ce-table-scroll"><table className="table ce-measurement-table"><caption>Voltage drop and current through each resistor</caption><thead><tr><th scope="col">Part</th><th scope="col">Resistance</th><th scope="col">Voltage drop</th><th scope="col">Current</th></tr></thead><tbody>{result.components.map(r => <tr key={r.id}><th scope="row"><Tex tex={symbol(names.get(r.id)!)} /></th><td>{f(r.resistance)} Ω</td><td>{r.voltage === null ? 'Indeterminate' : `${f(r.voltage)} V`}</td><td>{r.current === null ? 'Indeterminate' : `${f(r.current)} A`}</td></tr>)}</tbody></table></div><p className="helper-text">For each part, V = IR. Values are rounded.</p></section>}
    </div>
  </details>
}

export default function CircuitExplorer() {
  const [circuit, setCircuit] = useState<Circuit>(initialCircuit)
  const [selected, setSelected] = useState<string | null>('r1')
  const [selectedWire, setSelectedWire] = useState<string | null>(null)
  const [voltage, setVoltage] = useState(9)
  const [voltageInput, setVoltageInput] = useState('9')
  const [custom, setCustom] = useState('33')
  const [error, setError] = useState('')
  const [voltageError, setVoltageError] = useState('')
  const [message, setMessage] = useState('Draw straight wires between the battery and resistor terminals to build your circuit.')
  const [armed, setArmed] = useState<number | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [hover, setHover] = useState<Target | null>(null)
  const [wireStart, setWireStart] = useState<Point | null>(null)
  const [wireCursor, setWireCursor] = useState<Point | null>(null)
  const wireStartRef = useRef<Point | null>(null)
  const wireGestureRef = useRef<WireGesture | null>(null)
  const dragRef = useRef<Drag | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const nextId = useRef(2)
  const resistors = parts(circuit).sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
  const names = new Map(resistors.map(r => [r.id, `R${r.id.slice(1)}`]))
  const readings = measure(circuit, voltage)
  const component = readings.components.find(r => r.id === selected)
  const movingId = drag?.moved && drag.payload.kind === 'move' ? drag.payload.id : null
  const displayed = movingId ? remove(circuit, movingId) : circuit
  const renderedParts = [...parts(displayed), ...resistors.filter(r => r.id === movingId)]
  const sites = wireSites(displayed)
  const nodes = new Map(displayed.nodes.map((n, i) => [n.id, `J${i + 1}`]))
  const draggedPart = drag?.payload.kind === 'new' ? drag.payload.resistance : resistors.find(r => r.id === movingId)?.resistance ?? 0
  const placementActive = armed !== null || !!drag?.moved

  function clearDrag() { dragRef.current = null; setDrag(null); setHover(null) }
  function cancelWire() { wireStartRef.current = null; wireGestureRef.current = null; setWireStart(null); setWireCursor(null) }
  function beginWire(point: Point) {
    wireStartRef.current = point; setWireStart(point); setWireCursor(point)
    setMessage('Wire started. Choose its other endpoint, or choose a blank point for a corner.')
  }
  function inside(point: Point) {
    const bounds = boardRef.current?.getBoundingClientRect()
    return !!bounds && point.x >= bounds.left && point.x <= bounds.right && point.y >= bounds.top && point.y <= bounds.bottom
  }
  function svgPoint(point: Point): Point {
    const matrix = svgRef.current?.getScreenCTM()
    return matrix ? new DOMPoint(point.x, point.y).matrixTransform(matrix.inverse()) : point
  }
  function finishWire(start: Point, end: Point) {
    try {
      setCircuit(drawWire(circuit, start, end)); cancelWire(); setError(''); setSelectedWire(null)
      setMessage('Straight wire added. Draw another segment from a terminal or junction to continue.')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Choose a different wire endpoint.') }
  }
  function activateWire(point: Point) {
    if (armed !== null) { commit(armed, nearestWire(circuit, point)); return }
    if (wireStartRef.current) finishWire(wireStartRef.current, point)
    else beginWire(point)
  }
  function pointerDownWire(event: ReactPointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || armed !== null || dragRef.current || (event.target as Element).closest('.ce-resistor')) return
    const client = { x: event.clientX, y: event.clientY }
    const point = anchorAt(circuit, svgPoint(client))
    const start = wireStartRef.current ?? point
    wireGestureRef.current = { start, clientStart: client, moved: false, completing: wireStartRef.current !== null }
    if (!wireStartRef.current) beginWire(start)
    const wire = nearestWire(circuit, point, 12)
    setSelectedWire(wire?.edge ?? null)
    setWireCursor(point)
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function pointerMoveWire(event: ReactPointerEvent<SVGSVGElement>) {
    if (dragRef.current) return
    const client = { x: event.clientX, y: event.clientY }
    if (armed !== null) { setHover(nearestWire(circuit, svgPoint(client))); return }
    const gesture = wireGestureRef.current
    if (gesture && Math.hypot(client.x - gesture.clientStart.x, client.y - gesture.clientStart.y) > 8) gesture.moved = true
    if (wireStartRef.current) setWireCursor(anchorAt(circuit, svgPoint(client)))
  }
  function pointerUpWire(event: ReactPointerEvent<SVGSVGElement>) {
    const gesture = wireGestureRef.current
    if (!gesture) return
    wireGestureRef.current = null
    const client = { x: event.clientX, y: event.clientY }
    if (!inside(client)) { cancelWire(); return }
    if (gesture.moved || gesture.completing) finishWire(gesture.start, anchorAt(circuit, svgPoint(client)))
  }
  function commit(resistance: number, target: Target | null, base: Circuit = circuit, id = `r${nextId.current++}`) {
    if (!target) { setError('Draw a wire first, then insert the resistor directly on it.'); return }
    try {
      const next = place(base, target, resistance, id)
      const result = measure(next, voltage)
      if (!result.shorted && !Number.isFinite(result.current)) throw new Error('That value exceeds the numeric range. Try a larger resistance.')
      setCircuit(next); setSelected(id); setSelectedWire(null); setArmed(null); setHover(null); setError(''); cancelWire()
      setMessage(`${f(resistance)} Ω inserted on your wire. No other wires were added.`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to insert that resistor.') }
  }
  function deleteEdge(id: string) {
    setCircuit(remove(circuit, id)); if (selected === id) setSelected(null)
    setSelectedWire(null); cancelWire(); setError(''); setMessage('Removed. The remaining wires stay where you drew them.')
  }
  function choose(resistance: number) {
    if (resistors.length >= LIMIT) { setError('Remove a resistor before adding another; this workbench holds five.'); return }
    setArmed(resistance); cancelWire(); setError(''); setHover(null)
    setMessage(`${f(resistance)} Ω ready. Click a wire you have drawn to insert it.`)
  }
  function startDrag(event: ReactPointerEvent<Element>, payload: Payload) {
    if (event.button !== 0 || dragRef.current || (event.target as Element).closest('button, input')) return
    if (payload.kind === 'new' && resistors.length >= LIMIT) { setError('Remove a resistor before adding another.'); return }
    if (payload.kind === 'move' && armed !== null) return
    event.stopPropagation(); cancelWire()
    event.currentTarget.setPointerCapture(event.pointerId)
    if (payload.kind === 'move') { setSelected(payload.id); setSelectedWire(null) }
    else setArmed(null)
    const point = { x: event.clientX, y: event.clientY }
    const next: Drag = { payload, start: point, point, moved: false }
    dragRef.current = next; setDrag(next)
  }
  function moveDrag(event: ReactPointerEvent<Element>) {
    const current = dragRef.current
    if (!current) return
    const point = { x: event.clientX, y: event.clientY }
    const next = { ...current, point, moved: current.moved || Math.hypot(point.x - current.start.x, point.y - current.start.y) > 8 }
    dragRef.current = next; setDrag(next)
    setHover(next.moved && inside(point) ? nearestWire(displayed, svgPoint(point)) : null)
    if (next.moved && next.payload.kind === 'move' && (point.x < 0 || point.y < 0 || point.x > window.innerWidth || point.y > window.innerHeight)) { deleteEdge(next.payload.id); clearDrag() }
  }
  function releaseDrag(event: ReactPointerEvent<Element>) {
    const current = dragRef.current
    if (!current) return
    if (current.moved) {
      const point = { x: event.clientX, y: event.clientY }
      if (inside(point)) {
        const at = svgPoint(point), target = nearestWire(displayed, at)
        if (current.payload.kind === 'new') commit(current.payload.resistance, target)
        else {
          const id = current.payload.id, part = resistors.find(r => r.id === id)
          if (part && target) commit(part.resistance, target, displayed, id)
          else if (part) {
            try { setCircuit(relocate(circuit, id, at)); setError(''); setMessage('Resistor moved. Draw any remaining wire connections to its terminals.') }
            catch (reason) { setError(reason instanceof Error ? reason.message : 'Choose an open position inside the board.') }
          }
        }
      } else if (current.payload.kind === 'move') deleteEdge(current.payload.id)
    }
    clearDrag()
  }
  const dragEvents = { onPointerMove: moveDrag, onPointerUp: releaseDrag, onPointerCancel: clearDrag, onLostPointerCapture: clearDrag }

  const controls = <>
    <section className="panel"><h2 className="h5 eyebrow">Parts drawer</h2><p className="muted">Insert a resistor on a wire you have drawn.</p>
      <div className="ce-parts">{PRESETS.map(value => <div className="ce-part" key={value} onPointerDown={e => startDrag(e, { kind: 'new', resistance: value })} {...dragEvents}><span aria-hidden="true" className="ce-part-symbol">─▰─</span><strong>{f(value)} Ω</strong><button className="btn" disabled={resistors.length >= LIMIT} onClick={() => choose(value)} aria-label={`Choose ${value} ohm resistor`}>Insert</button></div>)}</div>
      <form className="ce-custom" onSubmit={e => { e.preventDefault(); const value = resistanceValue(custom); if (value === null) setError('Enter a number from 0 to 100 Ω.'); else choose(value) }}>
        <label className="label" htmlFor="ce-resistance">Custom resistance (0–100 Ω)</label><div className="op-field__row"><input id="ce-resistance" type="number" min="0" max="100" step="any" value={custom} onChange={e => { setCustom(e.target.value); setError('') }} aria-invalid={!!error} /><button className="btn" disabled={resistors.length >= LIMIT}>Insert</button></div>
      </form>{error && <p className="ce-error" role="alert">{error}</p>}<p className="helper-text">{resistors.length} / {LIMIT} parts. A 0 Ω part is an ideal link.</p>
    </section>
    <section className="panel ce-placement"><h2 className="h5 eyebrow">Insert on a wire</h2><p>Draw a wire, choose a resistor, then click the wire or drop the part directly onto it.</p>
      {armed !== null && <><p><strong>{f(armed)} Ω ready to insert</strong></p><button className="btn" onClick={() => { setArmed(null); setHover(null); setMessage('Resistor insertion cancelled. You can draw wires again.') }}>Cancel insertion</button></>}
    </section>
    <section className="panel"><h2 className="h5 eyebrow">Draw wires</h2><p>Drag between terminals, or click a start point and then an endpoint. Every segment is a straight line; choose blank points to make corners.</p><p className="helper-text">Wire endpoints snap to terminals and existing wires. Crossings connect only at a solid junction dot.</p>
      <div className="ce-wire-actions"><button className="btn" disabled={!wireStart} onClick={cancelWire}>Cancel wire</button><button className="btn" disabled={!selectedWire || !circuit.edges.some(e => e.id === selectedWire)} onClick={() => selectedWire && deleteEdge(selectedWire)}>Delete selected wire</button></div>
      <p className="helper-text">Keyboard: focus a terminal and press Enter to select an endpoint. On the board, use arrow keys and Enter to choose corners. Escape cancels.</p>
    </section>
    <section className="panel"><h2 className="h5 eyebrow">Battery</h2><form onSubmit={e => { e.preventDefault(); const value = positiveValue(voltageInput); if (value === null) { setVoltageError('Enter a positive battery voltage.'); return } const result = measure(circuit, value); if (!result.shorted && !Number.isFinite(result.current)) { setVoltageError('That voltage exceeds the numeric range.'); return } setVoltage(value); setVoltageError(''); setMessage(`Battery set to ${f(value)} V.`) }}><label className="label" htmlFor="ce-voltage">Voltage (V)</label><div className="op-field__row"><input id="ce-voltage" type="number" step="any" value={voltageInput} onChange={e => { setVoltageInput(e.target.value); setVoltageError('') }} aria-invalid={!!voltageError} /><button className="btn">Apply</button></div></form>{voltageError && <p className="ce-error" role="alert">{voltageError}</p>}</section>
  </>
  const info = <>
    <section className="panel"><h2 className="h5 eyebrow">Circuit measurements</h2><MetricsDisplay metrics={[{ label: 'Equivalent resistance', value: `${f(readings.resistance)} Ω` }, { label: 'Total current', value: readings.shorted ? 'No finite solution' : `${f(readings.current)} A` }]} />{readings.shorted && <p className="ce-error">Short circuit: a zero-ohm path joins the battery terminals.</p>}{readings.current === 0 && <p>Open circuit · no current</p>}</section>
    <section className="panel"><h2 className="h5 eyebrow">{component ? names.get(component.id) : 'Inspect a resistor'}</h2>{component ? <dl className="ce-readings"><div><dt>Resistance</dt><dd>{f(component.resistance)} Ω</dd></div><div><dt>Voltage drop</dt><dd>{component.voltage === null ? 'Indeterminate' : `${f(component.voltage)} V`}</dd></div><div><dt>Current</dt><dd>{component.current === null ? 'Indeterminate' : `${f(component.current)} A`}</dd></div></dl> : <p>Select a resistor to inspect it.</p>}</section>
  </>

  function renderPart(part: Resistor) {
    const p = position(part)
    return <g key={part.id} transform={`translate(${p.x} ${p.y})`} style={part.id === movingId ? { opacity: 0 } : undefined} className={`ce-resistor ${selected === part.id ? 'ce-resistor--selected' : ''}`} role="button" tabIndex={0} aria-label={`${names.get(part.id)}, ${f(part.resistance)} ohms. Drag to move or press Delete to remove.`} aria-pressed={selected === part.id} onPointerDown={e => startDrag(e, { kind: 'move', id: part.id })} {...dragEvents} onClick={e => { e.stopPropagation(); setSelected(part.id); setSelectedWire(null) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(part.id); setSelectedWire(null) } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteEdge(part.id) } }}>
      <g transform={`rotate(${p.angle})`}><rect className="ce-resistor-body" x={-p.length / 2} y="-15" width={p.length} height="30" /><path d={`M ${-p.length / 4} -14 V 14 M ${p.length / 4} -14 V 14`} className="ce-bands" /></g>
      <text x={p.vertical ? 35 : 0} y={p.vertical ? -8 : -29} textAnchor={p.vertical ? 'start' : 'middle'} className="ce-svg-label">{names.get(part.id)}</text><text x={p.vertical ? 35 : 0} y={p.vertical ? 20 : 44} textAnchor={p.vertical ? 'start' : 'middle'} className="ce-svg-label">{f(part.resistance)} Ω</text>
    </g>
  }
  return <main className="page ce-page"><div className="container container--wide"><Link className="back-link" to="/physics">Physics widgets</Link><header className="ce-heading"><div><p className="eyebrow">Electricity · Interactive workbench</p><h1 className="h1">Circuit Explorer</h1><p className="lead">Draw the wires. Build your circuit.</p></div><button className="btn" onClick={() => { setCircuit(initialCircuit()); setSelected('r1'); setSelectedWire(null); setVoltage(9); setVoltageInput('9'); setError(''); setVoltageError(''); setArmed(null); cancelWire(); clearDrag(); setMessage('Reset to a battery and one unconnected 10 Ω resistor. Draw your wires to begin.') }}>Reset circuit</button></header>
    <WidgetShell controls={controls} info={info} className="ce-shell">
      <section className="panel ce-board-panel"><div className="ce-board-heading"><h2 className="h5 eyebrow">Your circuit</h2><span className="ce-live">{readings.shorted ? 'Short circuit' : readings.current === 0 ? 'Circuit open' : 'Circuit connected'}</span></div>
        <div ref={boardRef} className={`ce-board ${placementActive ? 'ce-board--placing' : ''} ${wireStart ? 'ce-board--drawing' : ''}`}><svg ref={svgRef} viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`} preserveAspectRatio="xMidYMid meet" role="group" tabIndex={0} aria-label={`Circuit board. ${resistors.length} resistors. Draw straight wires with pointer gestures, or arrow keys and Enter.`}
          onPointerDown={pointerDownWire} onPointerMove={pointerMoveWire} onPointerUp={pointerUpWire} onPointerCancel={cancelWire} onLostPointerCapture={() => { if (wireGestureRef.current) cancelWire() }}
          onClick={e => { if (armed !== null && !dragRef.current?.moved) commit(armed, nearestWire(circuit, svgPoint({ x: e.clientX, y: e.clientY }))) }}
          onKeyDown={e => {
            if (e.key === 'Escape') { cancelWire(); setArmed(null); setHover(null); return }
            if (e.target !== e.currentTarget) return
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
              e.preventDefault(); const p = wireCursor ?? wireStart ?? { x: 440, y: 320 }
              setWireCursor(anchorAt(circuit, { x: p.x + (e.key === 'ArrowLeft' ? -GRID : e.key === 'ArrowRight' ? GRID : 0), y: p.y + (e.key === 'ArrowUp' ? -GRID : e.key === 'ArrowDown' ? GRID : 0) }))
            } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateWire(wireCursor ?? { x: 440, y: 320 }) }
          }}>
          <title>Fixed circuit workbench with manually drawn straight wires</title>
          {displayed.edges.map(edge => {
            const d = edge.points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ')
            return <g key={edge.id}><path d={d} className="ce-wire-halo" /><path d={d} className={`ce-wire ${selectedWire === edge.id ? 'ce-wire--selected' : ''}`} />{edge.kind === 'wire' && <path d={d} className="ce-wire-hit" role="button" tabIndex={0} aria-label={`Wire ${edge.id}. Press Delete to remove.`} onFocus={() => setSelectedWire(edge.id)} onClick={e => { if (armed !== null) { e.stopPropagation(); commit(armed, { kind: 'wire', edge: edge.id, point: svgPoint({ x: e.clientX, y: e.clientY }) }) } }} onKeyDown={e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteEdge(edge.id) } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const a = edge.points[0], b = edge.points[edge.points.length - 1]; activateWire({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }) } }} />}</g>
          })}
          <path d="M 80 240 V 267 M 80 293 V 320" className="ce-wire ce-battery-lead" /><path d="M 55 267 H 105 M 65 293 H 95" className="ce-battery" /><text x="30" y="252" className="ce-svg-label">+</text><text x="30" y="315" className="ce-svg-label">−</text><text x="24" y="360" className="ce-svg-label">{f(voltage)} V</text>
          {sites.map((site, i) => <g key={`${site.edge}-${i}`} className={`ce-wire-site ${placementActive ? 'ce-wire-site--active' : ''}`} role="button" tabIndex={0} aria-label={`Insert resistor on wire ${i + 1}`} transform={`translate(${site.point.x} ${site.point.y})`} onClick={e => { if (armed !== null) { e.stopPropagation(); commit(armed, site) } }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (armed !== null) commit(armed, site); else activateWire(site.point) } }}><circle r="14" className="ce-hit-target" /><circle r="5" className="ce-site-dot" /></g>)}
          {displayed.nodes.map(n => <g key={n.id} className={`ce-junction ${wireStart && Math.hypot(n.x - wireStart.x, n.y - wireStart.y) < 1 ? 'ce-junction--selected' : ''}`} transform={`translate(${n.x} ${n.y})`} role="button" tabIndex={0} aria-label={`${n.id === circuit.positive ? 'Battery positive terminal' : n.id === circuit.negative ? 'Battery negative terminal' : `Terminal ${nodes.get(n.id)}`}. Enter selects a wire endpoint.`} onClick={e => { if (e.detail === 0) { e.stopPropagation(); activateWire(n) } }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateWire(n) } }}><circle r="14" className="ce-hit-target" /><circle r="6" className="ce-junction-dot" /><text x="10" y="-12" className="ce-junction-label">{nodes.get(n.id)}</text></g>)}
          {renderedParts.map(renderPart)}
          {wireStart && wireCursor && <g className="ce-wire-draft"><line x1={wireStart.x} y1={wireStart.y} x2={wireCursor.x} y2={wireCursor.y} /><circle cx={wireCursor.x} cy={wireCursor.y} r="7" /></g>}
          {!wireStart && wireCursor && <circle cx={wireCursor.x} cy={wireCursor.y} r="7" className="ce-keyboard-cursor" />}
          {hover && placementActive && <g className="ce-placement-preview" transform={`translate(${hover.point.x} ${hover.point.y})`}><rect x="-42" y="-19" width="84" height="38" /><text textAnchor="middle" y="6">Insert</text></g>}
        </svg></div><p className="ce-status" role="status">{message}</p><div className="ce-installed" aria-label="Installed resistors">{resistors.map(r => <button key={r.id} className={`btn ${selected === r.id ? 'ce-selected' : ''}`} aria-pressed={selected === r.id} onClick={() => { setSelected(r.id); setSelectedWire(null) }} onKeyDown={e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteEdge(r.id) } }}>{names.get(r.id)} · {f(r.resistance)} Ω</button>)}</div><p className="helper-text">Draw one straight segment at a time. Drag a resistor off the board to delete it. Moving a resistor never draws or stretches wires.</p>
      </section>
      <Calculations circuit={circuit} voltage={voltage} names={names} />
    </WidgetShell><p className="ce-model-note muted">Ideal components. Heating and battery limits are not modeled.</p>
    {drag?.moved && <div className="ce-drag-preview" aria-hidden="true" style={{ left: drag.point.x, top: drag.point.y }}>─▰─ {f(draggedPart)} Ω{drag.payload.kind === 'move' && !inside(drag.point) ? ' · Release to delete' : ''}</div>}
  </div></main>
}
