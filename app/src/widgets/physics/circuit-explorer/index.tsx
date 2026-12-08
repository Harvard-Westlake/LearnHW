import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { Tex } from '../../../components/tex'
import { MetricsDisplay, WidgetShell } from '../../../components/widget'
import { BOARD_HEIGHT, BOARD_WIDTH, GRID, LIMIT, addResistor, anchorAt, diagnose, drawWire, format as f, initialCircuit, measure, nearestWire, parts, place, position, positiveValue, reductions, relocate, remove, resistanceValue, wireSites, type Circuit, type Point, type Resistor } from './model'
import './style.css'
import { endWireGesture, moveWireGesture, type WireGesture } from './gestures'
import { handleSelectionDelete } from './deletion'

const PRESETS = [1, 4.7, 10, 22, 47, 100]
type Payload = { kind: 'new'; resistance: number } | { kind: 'move'; id: string }
type Drag = { payload: Payload; start: Point; point: Point; moved: boolean }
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
  const [message, setMessage] = useState('Drag to draw wires. Click a resistor or wire to select it for deletion.')
  const [armed, setArmed] = useState<number | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [hover, setHover] = useState<Point | null>(null)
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
  const diagnostics = diagnose(circuit)
  const component = readings.components.find(r => r.id === selected)
  const movingId = drag?.moved && drag.payload.kind === 'move' ? drag.payload.id : null
  const displayed = movingId ? remove(circuit, movingId) : circuit
  const renderedParts = [...parts(displayed), ...resistors.filter(r => r.id === movingId)]
  const sites = wireSites(displayed)
  const nodes = new Map(displayed.nodes.map((n, i) => [n.id, `J${i + 1}`]))
  const draggedPart = drag?.payload.kind === 'new' ? drag.payload.resistance : resistors.find(r => r.id === movingId)?.resistance ?? 0
  const placementActive = armed !== null || !!drag?.moved
  const selectedEdge = circuit.edges.find(e => e.id === (selectedWire ?? selected))
  const selectionLabel = selectedEdge?.kind === 'wire' ? 'Wire' : selectedEdge ? names.get(selectedEdge.id) : null
  const placementPoint = hover ?? (armed !== null ? wireCursor : null)
  const previewOnWire = placementPoint ? nearestWire(displayed, placementPoint) : null
  const shortingEdge = circuit.edges.find(e => e.kind === 'wire' && diagnostics.shortEdges.has(e.id))
    ?? circuit.edges.find(e => diagnostics.shortEdges.has(e.id))

  function clearDrag() { dragRef.current = null; setDrag(null); setHover(null) }
  const cancelWire = useCallback(() => { wireStartRef.current = null; wireGestureRef.current = null; setWireStart(null); setWireCursor(null) }, [])
  function beginWire(point: Point) {
    wireStartRef.current = point; setWireStart(point); setWireCursor(point)
    setMessage('Keyboard wire started. Choose its other endpoint with the arrow keys and Enter, or Escape to cancel.')
  }
  function selectEdge(id: string | null) {
    const edge = circuit.edges.find(e => e.id === id)
    setSelected(edge?.kind === 'resistor' ? edge.id : null)
    setSelectedWire(edge?.kind === 'wire' ? edge.id : null)
    setMessage(edge ? `${edge.kind === 'wire' ? 'Wire' : names.get(edge.id)} selected. Use the Delete button above the board or press Delete.` : 'Drag to draw a wire. Click a resistor or wire to select it.')
  }
  function inside(point: Point) {
    const bounds = boardRef.current?.getBoundingClientRect()
    return !!bounds && point.x >= bounds.left && point.x <= bounds.right && point.y >= bounds.top && point.y <= bounds.bottom
  }
  function svgPoint(point: Point): Point {
    const matrix = svgRef.current?.getScreenCTM()
    return matrix ? new DOMPoint(point.x, point.y).matrixTransform(matrix.inverse()) : point
  }
  function wireAtClient(point: Point) {
    const matrix = svgRef.current?.getScreenCTM()
    const scale = matrix ? Math.hypot(matrix.a, matrix.b) : 1
    return nearestWire(circuit, svgPoint(point), 24 / (scale || 1))
  }
  function finishWire(start: Point, end: Point) {
    try {
      setCircuit(drawWire(circuit, start, end)); setError(''); setSelected(null); setSelectedWire(null)
      setMessage('Straight wire added. Drag from a terminal or junction to draw the next segment.')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Choose a different wire endpoint.') }
    cancelWire()
  }
  function activateWire(point: Point) {
    if (armed !== null) { commit(armed, point); return }
    if (wireStartRef.current) finishWire(wireStartRef.current, point)
    else beginWire(point)
  }
  function pointerDownWire(event: ReactPointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || armed !== null || dragRef.current || (event.target as Element).closest('.ce-resistor')) return
    if (wireGestureRef.current) return
    const client = { x: event.clientX, y: event.clientY }
    const hit = wireAtClient(client)
    const nodeId = (event.target as Element).closest('[data-node-id]')?.getAttribute('data-node-id')
    const node = circuit.nodes.find(n => n.id === nodeId)
    const point = node ?? hit?.point ?? anchorAt(circuit, svgPoint(client))
    const wireId = hit?.edge ?? (event.target as Element).closest('[data-wire-id]')?.getAttribute('data-wire-id') ?? null
    cancelWire()
    // A press alone does not start a draft or create a wire.
    wireGestureRef.current = { start: point, clientStart: client, pointerId: event.pointerId, moved: false, wireId }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function pointerMoveWire(event: ReactPointerEvent<SVGSVGElement>) {
    if (dragRef.current) return
    const client = { x: event.clientX, y: event.clientY }
    if (armed !== null) { setHover(svgPoint(client)); return }
    const gesture = wireGestureRef.current
    if (gesture) {
      if (event.pointerId !== gesture.pointerId) return
      const next = moveWireGesture(gesture, event.pointerId, client)
      wireGestureRef.current = next
      if (!gesture.moved && next.moved) {
        wireStartRef.current = gesture.start; setWireStart(gesture.start)
      }
      if (next.moved) setWireCursor(anchorAt(circuit, svgPoint(client)))
    } else if (wireStartRef.current) setWireCursor(anchorAt(circuit, svgPoint(client)))
  }
  function pointerUpWire(event: ReactPointerEvent<SVGSVGElement>) {
    const gesture = wireGestureRef.current
    if (!gesture) return
    const client = { x: event.clientX, y: event.clientY }
    const action = endWireGesture(gesture, event.pointerId, client, inside(client))
    if (action.kind === 'ignore') return
    wireGestureRef.current = null
    if (action.kind === 'draw') finishWire(action.start, anchorAt(circuit, svgPoint(client)))
    else { cancelWire(); if (action.kind === 'select') selectEdge(action.id) }
  }
  function commit(resistance: number, point: Point, base: Circuit = circuit, id = `r${nextId.current++}`) {
    try {
      const target = nearestWire(base, point)
      const next = target ? place(base, target, resistance, id) : addResistor(base, point, resistance, id)
      const result = measure(next, voltage)
      if (!result.shorted && !Number.isFinite(result.current)) throw new Error('That value exceeds the numeric range. Try a larger resistance.')
      setCircuit(next); setSelected(id); setSelectedWire(null); setArmed(null); setHover(null); setError(''); cancelWire()
      setMessage(target ? `${id.toUpperCase()} inserted on your wire.` : `${id.toUpperCase()} placed. Drag wires to connect its two terminals.`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to place that resistor.') }
  }
  const deleteEdge = useCallback((id: string) => {
    const label = circuit.edges.find(e => e.id === id)?.kind === 'wire' ? 'Wire' : id.toUpperCase()
    setCircuit(current => remove(current, id)); setSelected(null); setSelectedWire(null); cancelWire(); setError('')
    setMessage(`${label} deleted. The other wires stay where you drew them.`)
    svgRef.current?.focus({ preventScroll: true })
  }, [circuit, cancelWire])

  useEffect(() => {
    const id = selectedWire && circuit.edges.some(edge => edge.kind === 'wire' && edge.id === selectedWire) ? selectedWire : null
    const onDelete = (event: KeyboardEvent) => handleSelectionDelete(event, id, deleteEdge)
    // Capture before local SVG handlers so one key press deletes exactly once.
    window.addEventListener('keydown', onDelete, true)
    return () => window.removeEventListener('keydown', onDelete, true)
  }, [selectedWire, circuit, deleteEdge])

  function choose(resistance: number) {
    if (resistors.length >= LIMIT) { setError('Remove a resistor before adding another; this workbench holds five.'); return }
    setArmed(resistance); cancelWire(); setWireCursor({ x: 440, y: 320 }); setError(''); setHover(null)
    setMessage(`${resistance} Ω ready. Click anywhere inside the board, or use arrow keys and Enter. Drop on a wire to insert it.`)
    svgRef.current?.focus()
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
    setHover(next.moved && inside(point) ? svgPoint(point) : null)
    if (next.moved && next.payload.kind === 'move' && (point.x < 0 || point.y < 0 || point.x > window.innerWidth || point.y > window.innerHeight)) { deleteEdge(next.payload.id); clearDrag() }
  }
  function releaseDrag(event: ReactPointerEvent<Element>) {
    const current = dragRef.current
    if (!current) return
    if (current.moved) {
      const point = { x: event.clientX, y: event.clientY }
      if (inside(point)) {
        const at = svgPoint(point), target = nearestWire(displayed, at)
        if (current.payload.kind === 'new') commit(current.payload.resistance, at)
        else {
          const id = current.payload.id, part = resistors.find(r => r.id === id)
          if (part && target) commit(part.resistance, at, displayed, id)
          else if (part) {
            try { setCircuit(relocate(circuit, id, at)); setError(''); setMessage(`${names.get(id)} moved. Draw any remaining wire connections to its terminals.`) }
            catch (reason) { setError(reason instanceof Error ? reason.message : 'Choose an open position inside the board.') }
          }
        }
      } else if (current.payload.kind === 'move') deleteEdge(current.payload.id)
    }
    clearDrag()
  }
  const dragEvents = { onPointerMove: moveDrag, onPointerUp: releaseDrag, onPointerCancel: clearDrag, onLostPointerCapture: clearDrag }

  const controls = <>
    <section className="panel"><h2 className="h5 eyebrow">Parts drawer</h2><p className="muted">Place resistors anywhere on the board. Drop onto a wire to insert one.</p>
      <div className="ce-parts">{PRESETS.map(value => <div className="ce-part" key={value} onPointerDown={e => startDrag(e, { kind: 'new', resistance: value })} {...dragEvents}><span aria-hidden="true" className="ce-part-symbol">─▰─</span><strong>{f(value)} Ω</strong><button className="btn" disabled={resistors.length >= LIMIT} onClick={() => choose(value)} aria-label={`Place ${value} ohm resistor`}>Place</button></div>)}</div>
      <form className="ce-custom" onSubmit={e => { e.preventDefault(); const value = resistanceValue(custom); if (value === null) setError('Enter a number from 0 to 100 Ω.'); else choose(value) }}>
        <label className="label" htmlFor="ce-resistance">Custom resistance (0–100 Ω)</label><div className="op-field__row"><input id="ce-resistance" type="number" min="0" max="100" step="any" value={custom} onChange={e => { setCustom(e.target.value); setError('') }} aria-invalid={!!error} aria-describedby={error ? 'ce-placement-error' : undefined} /><button className="btn" disabled={resistors.length >= LIMIT}>Place</button></div>
      </form>{error && <p className="ce-error" id="ce-placement-error" role="alert">{error}</p>}<p className="helper-text">{resistors.length} / {LIMIT} parts. A 0 Ω part is an ideal link.</p>
      {armed !== null && <><p><strong>{f(armed)} Ω ready to place</strong></p><button className="btn" onClick={() => { setArmed(null); setHover(null); setWireCursor(null); setMessage('Placement cancelled.') }}>Cancel placement</button></>}
    </section>
    <section className="panel ce-voltage-panel" aria-label="Battery voltage"><form className="ce-voltage-form" onSubmit={e => { e.preventDefault(); const value = positiveValue(voltageInput); if (value === null) { setVoltageError('Enter a positive battery voltage.'); return } const result = measure(circuit, value); if (!result.shorted && !Number.isFinite(result.current)) { setVoltageError('That voltage exceeds the numeric range.'); return } setVoltage(value); setVoltageError(''); setMessage(`Battery set to ${f(value)} V.`) }}><label className="label" htmlFor="ce-voltage">Battery voltage (V)</label><div className="ce-voltage-row"><input id="ce-voltage" type="number" step="any" value={voltageInput} onChange={e => { setVoltageInput(e.target.value); setVoltageError('') }} aria-invalid={!!voltageError} aria-describedby={voltageError ? 'ce-voltage-error' : undefined} /><button className="btn">Apply voltage</button></div>{voltageError && <p className="ce-error" id="ce-voltage-error" role="alert">{voltageError}</p>}</form></section>
    <section className="panel"><h2 className="h5 eyebrow">Build and edit</h2><p><strong>Drag to draw.</strong> Draw each straight wire segment from a terminal, junction, or blank point. Endpoints snap into place.</p><p><strong>Click to select.</strong> Click a wire or resistor, then use the Delete button above the board. Wires have a wider selection area than their visible line.</p><p className="helper-text">Move a resistor by dragging it, or drag it outside the board to delete it. Wires join only at solid dots.</p>
      <p className="helper-text">Keyboard: Tab to a part or wire to select it; Delete removes it. Enter on a terminal starts a wire. On the board, arrows move the cursor and Enter chooses endpoints or places a resistor. Escape cancels.</p>
    </section>
  </>
  const info = <>
    <div className="ce-diagram-actions" aria-label="Circuit actions"><button className="btn ce-reset-button" onClick={() => { setCircuit(initialCircuit()); setSelected('r1'); setSelectedWire(null); setVoltage(9); setVoltageInput('9'); setError(''); setVoltageError(''); setArmed(null); cancelWire(); clearDrag(); setMessage('Reset to a battery and one unconnected 10 Ω resistor.') }}>Reset circuit</button></div>
    <section className="panel"><h2 className="h5 eyebrow">Circuit measurements</h2><MetricsDisplay metrics={[{ label: 'Equivalent resistance', value: `${f(readings.resistance)} Ω` }, { label: 'Total current', value: readings.shorted ? 'No finite solution' : `${f(readings.current)} A` }]} /></section>
    <section className="panel"><h2 className="h5 eyebrow">{component ? names.get(component.id) : 'Inspect a resistor'}</h2>{component ? <dl className="ce-readings"><div><dt>Resistance</dt><dd>{f(component.resistance)} Ω</dd></div><div><dt>Voltage drop</dt><dd>{component.voltage === null ? 'Indeterminate' : `${f(component.voltage)} V`}</dd></div><div><dt>Current</dt><dd>{component.current === null ? 'Indeterminate' : `${f(component.current)} A`}</dd></div></dl> : <p>Select a resistor to inspect it.</p>}</section>
  </>

  function renderPart(part: Resistor) {
    const p = position(part), shorted = diagnostics.shortEdges.has(part.id)
    return <g key={part.id} data-resistor-id={part.id} transform={`translate(${p.x} ${p.y})`} style={part.id === movingId ? { opacity: 0 } : undefined} className={`ce-resistor ${selected === part.id ? 'ce-resistor--selected' : ''} ${shorted ? 'ce-resistor--short' : ''}`} role="button" tabIndex={0} aria-label={`${names.get(part.id)}, ${f(part.resistance)} ohms${shorted ? ', on the short circuit path' : ''}. Select, then use Delete to remove.`} aria-pressed={selected === part.id} onPointerDown={e => startDrag(e, { kind: 'move', id: part.id })} {...dragEvents} onFocus={() => { setSelected(part.id); setSelectedWire(null) }} onClick={e => { e.stopPropagation(); selectEdge(part.id) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectEdge(part.id) } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteEdge(part.id) } }}>
      <g transform={`rotate(${p.angle})`}><rect className="ce-resistor-hit" x={-p.length / 2 - 14} y="-27" width={p.length + 28} height="54" /><rect className="ce-resistor-body" x={-p.length / 2} y="-15" width={p.length} height="30" /><path d={`M ${-p.length / 4} -14 V 14 M ${p.length / 4} -14 V 14`} className="ce-bands" /></g>
      <text x={p.vertical ? 35 : 0} y={p.vertical ? -8 : -29} textAnchor={p.vertical ? 'start' : 'middle'} className="ce-svg-label">{names.get(part.id)}</text><text x={p.vertical ? 35 : 0} y={p.vertical ? 20 : 44} textAnchor={p.vertical ? 'start' : 'middle'} className="ce-svg-label">{f(part.resistance)} Ω</text>
    </g>
  }
  return <main className="page ce-page"><div className="container container--wide"><Link className="back-link" to="/physics">Physics widgets</Link><header className="ce-heading"><div><p className="eyebrow">Electricity · Interactive workbench</p><h1 className="h1">Circuit Explorer</h1><p className="lead">Draw the wires. Build your circuit.</p></div></header>
    <WidgetShell controls={controls} info={info} className="ce-shell">
      <section className="panel ce-board-panel"><div className="ce-board-heading"><h2 className="h5 eyebrow">Your circuit</h2><span className="ce-live">{readings.shorted ? 'Short circuit' : readings.current === 0 ? 'Circuit open' : 'Circuit connected'}</span></div>
        <div className="ce-selection-bar" aria-label="Selected component"><span aria-live="polite">{selectionLabel ? `${selectionLabel} selected` : 'Click a resistor or wire to select it'}</span><button type="button" className="btn ce-delete-button" disabled={!selectedEdge} onClick={() => selectedEdge && deleteEdge(selectedEdge.id)}>{selectionLabel ? `Delete ${selectionLabel}` : 'Delete selection'}</button></div>
        <div id="ce-circuit-status" className={`ce-circuit-status ${readings.shorted ? 'ce-circuit-status--short' : readings.current === 0 ? 'ce-circuit-status--open' : 'ce-circuit-status--connected'}`} role="status">
          <div><strong>{readings.shorted ? 'Short circuit' : readings.current === 0 ? 'Open circuit' : 'Circuit connected'}</strong><span>{readings.shorted ? 'The amber dashed path bypasses the resistance.' : readings.current === 0 ? 'Connect the red-ringed terminals to complete a path through the battery.' : diagnostics.openNodes.size ? 'Current flows. Red rings mark remaining unconnected terminals.' : 'Current flows through the completed circuit.'}</span></div>
          {shortingEdge && <button className="btn" onClick={() => { selectEdge(shortingEdge.id); svgRef.current?.querySelector<SVGElement>(`[${shortingEdge.kind === 'wire' ? 'data-wire-id' : 'data-resistor-id'}="${shortingEdge.id}"]`)?.focus() }}>Select shorting part</button>}
        </div>
        <div ref={boardRef} className={`ce-board ${placementActive ? 'ce-board--placing' : ''} ${wireStart ? 'ce-board--drawing' : ''}`}><svg ref={svgRef} viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`} preserveAspectRatio="xMidYMid meet" role="group" tabIndex={0} aria-label={`Circuit board. ${resistors.length} resistors. Drag to draw; click to select.`} aria-describedby="ce-board-help ce-circuit-status"
          onPointerDown={pointerDownWire} onPointerMove={pointerMoveWire} onPointerUp={pointerUpWire} onPointerCancel={cancelWire} onLostPointerCapture={() => { if (wireGestureRef.current) cancelWire() }}
          onClick={e => { if (armed !== null && !dragRef.current?.moved) commit(armed, svgPoint({ x: e.clientX, y: e.clientY })) }}
          onKeyDown={e => {
            if (e.key === 'Escape') { cancelWire(); clearDrag(); setArmed(null); setHover(null); return }
            if (e.target !== e.currentTarget) return
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
              e.preventDefault(); const p = wireCursor ?? wireStart ?? { x: 440, y: 320 }
              setWireCursor(anchorAt(circuit, { x: p.x + (e.key === 'ArrowLeft' ? -GRID : e.key === 'ArrowRight' ? GRID : 0), y: p.y + (e.key === 'ArrowUp' ? -GRID : e.key === 'ArrowDown' ? GRID : 0) }))
            } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateWire(wireCursor ?? { x: 440, y: 320 }) }
            else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedEdge) { e.preventDefault(); deleteEdge(selectedEdge.id) }
          }}>
          <title>Fixed circuit workbench: drag wires, place resistors anywhere, click to select and delete</title>
          {displayed.edges.map(edge => {
            const d = edge.points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ')
            const shorted = diagnostics.shortEdges.has(edge.id)
            return <g key={edge.id} className="ce-edge"><path d={d} className="ce-wire-halo" />{selectedWire === edge.id && <path d={d} className="ce-selection-halo" />}<path d={d} className={`ce-wire ${shorted ? 'ce-wire--short' : ''} ${selectedWire === edge.id ? 'ce-wire--selected' : ''}`} />{edge.kind === 'wire' && <path d={d} className="ce-wire-hit" data-wire-id={edge.id} vectorEffect="non-scaling-stroke" role="button" tabIndex={0} aria-label={`Wire ${edge.id}${shorted ? ', on the short circuit path' : ''}. Select, then Delete to remove.`} aria-pressed={selectedWire === edge.id} onFocus={() => { setSelectedWire(edge.id); setSelected(null) }} onClick={e => { e.stopPropagation(); if (armed !== null) commit(armed, svgPoint({ x: e.clientX, y: e.clientY })); else if (e.detail === 0) selectEdge(edge.id) }} onKeyDown={e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteEdge(edge.id) } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectEdge(edge.id) } }} />}</g>
          })}
          <path d="M 80 240 V 267 M 80 293 V 320" className="ce-wire ce-battery-lead" /><path d="M 55 267 H 105 M 65 293 H 95" className="ce-battery" /><text x="30" y="252" className="ce-svg-label">+</text><text x="30" y="315" className="ce-svg-label">−</text><text x="24" y="360" className="ce-svg-label">{f(voltage)} V</text>
          {sites.map((site, i) => <g key={`${site.edge}-${i}`} data-wire-id={site.edge} className={`ce-wire-site ${placementActive ? 'ce-wire-site--active' : ''}`} role="button" tabIndex={0} aria-label={`Wire ${i + 1} insertion point`} transform={`translate(${site.point.x} ${site.point.y})`} onClick={e => { e.stopPropagation(); if (armed !== null) commit(armed, site.point); else if (e.detail === 0) selectEdge(site.edge) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (armed !== null) commit(armed, site.point); else selectEdge(site.edge) } }}><circle r="14" className="ce-hit-target" /><circle r="5" className="ce-site-dot" /></g>)}
          {displayed.nodes.map(n => {
            const open = diagnostics.openNodes.has(n.id), shorted = diagnostics.shortNodes.has(n.id)
            return <g key={n.id} data-node-id={n.id} className={`ce-junction ${wireStart && Math.hypot(n.x - wireStart.x, n.y - wireStart.y) < 1 ? 'ce-junction--selected' : ''} ${open ? 'ce-junction--open' : ''} ${shorted ? 'ce-junction--short' : ''}`} transform={`translate(${n.x} ${n.y})`} role="button" tabIndex={0} aria-label={`${n.id === circuit.positive ? 'Battery positive terminal' : n.id === circuit.negative ? 'Battery negative terminal' : `Terminal ${nodes.get(n.id)}`}${open ? ', unconnected' : ''}${shorted ? ', short circuit path' : ''}. Drag to draw a wire, or Enter to choose a keyboard endpoint.`} onClick={e => { if (e.detail === 0) { e.stopPropagation(); activateWire(n) } }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateWire(n) } }}><circle r="18" className="ce-hit-target" />{open && <circle r="13" className="ce-open-terminal" />}<circle r="6" className="ce-junction-dot" /><text x="15" y="-15" className="ce-junction-label">{nodes.get(n.id)}</text><title>{open ? 'Unconnected terminal' : shorted ? 'Short circuit path' : 'Connected junction'}</title></g>
          })}
          {renderedParts.map(renderPart)}
          {wireStart && wireCursor && <g className="ce-wire-draft"><line x1={wireStart.x} y1={wireStart.y} x2={wireCursor.x} y2={wireCursor.y} /><circle cx={wireCursor.x} cy={wireCursor.y} r="7" /></g>}
          {!wireStart && wireCursor && armed === null && <circle cx={wireCursor.x} cy={wireCursor.y} r="7" className="ce-keyboard-cursor" />}
          {placementPoint && placementActive && <g className="ce-placement-preview" transform={`translate(${previewOnWire?.point.x ?? placementPoint.x} ${previewOnWire?.point.y ?? placementPoint.y})`}><rect x="-42" y="-19" width="84" height="38" /><text textAnchor="middle" y="6">{previewOnWire ? 'Insert' : 'Place'}</text></g>}
        </svg></div><p className="ce-status" role="status">{message}</p><div className="ce-installed" aria-label="Installed resistors">{resistors.map(r => <button key={r.id} className={`btn ${selected === r.id ? 'ce-selected' : ''}`} aria-pressed={selected === r.id} onClick={() => selectEdge(r.id)} onKeyDown={e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteEdge(r.id) } }}>{names.get(r.id)} · {f(r.resistance)} Ω</button>)}</div><p className="helper-text" id="ce-board-help">Drag to draw straight wires; click to select a wire or resistor. Keyboard and assistive controls: Enter chooses wire endpoints, arrows move the board cursor, and Delete removes the selected item.</p>
      </section>
      <Calculations circuit={circuit} voltage={voltage} names={names} />
    </WidgetShell><p className="ce-model-note muted">Ideal components. Heating and battery limits are not modeled.</p>
    {drag?.moved && <div className="ce-drag-preview" aria-hidden="true" style={{ left: drag.point.x, top: drag.point.y }}>─▰─ {f(draggedPart)} Ω{drag.payload.kind === 'move' && !inside(drag.point) ? ' · Release to delete' : ''}</div>}
  </div></main>
}
