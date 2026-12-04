import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { Tex } from '../../../components/tex'
import { MetricsDisplay, WidgetShell } from '../../../components/widget'
import { LIMIT, format as f, initialCircuit, layout, measure, nearestWire, parts, place, position, positiveValue, reductions, remove, resistanceValue, splitWire, wireSites, type Circuit, type Point, type Resistor, type Target } from './model'
import './style.css'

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
  const [voltage, setVoltage] = useState(9)
  const [voltageInput, setVoltageInput] = useState('9')
  const [custom, setCustom] = useState('33')
  const [error, setError] = useState('')
  const [voltageError, setVoltageError] = useState('')
  const [message, setMessage] = useState('Place resistors on any wire around the loop, or connect a branch between any two junctions.')
  const [armed, setArmed] = useState<number | null>(null)
  const [mode, setMode] = useState<'wire' | 'branch'>('wire')
  const [branchFrom, setBranchFrom] = useState('a')
  const [branchTo, setBranchTo] = useState('b')
  const [nextEndpoint, setNextEndpoint] = useState<'from' | 'to'>('from')
  const [drag, setDrag] = useState<Drag | null>(null)
  const [hover, setHover] = useState<Target | null>(null)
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
  const drawing = layout(displayed)
  const renderedParts = [...parts(displayed), ...resistors.filter(r => r.id === movingId)]
  const sites = wireSites(displayed)
  const nodes = new Map(displayed.nodes.map((n, i) => [n.id, `J${i + 1}`]))
  const from = nodes.has(branchFrom) ? branchFrom : displayed.positive
  const to = nodes.has(branchTo) ? branchTo : displayed.negative
  const draggedPart = drag?.payload.kind === 'new' ? drag.payload.resistance : resistors.find(r => r.id === movingId)?.resistance ?? 0
  const placementActive = armed !== null || !!drag?.moved

  function clearDrag() { dragRef.current = null; setDrag(null); setHover(null) }
  function inside(point: Point) {
    const bounds = boardRef.current?.getBoundingClientRect()
    return !!bounds && point.x >= bounds.left && point.x <= bounds.right && point.y >= bounds.top && point.y <= bounds.bottom
  }
  function svgPoint(point: Point): Point {
    const matrix = svgRef.current?.getScreenCTM()
    return matrix ? new DOMPoint(point.x, point.y).matrixTransform(matrix.inverse()) : point
  }
  function targetAt(point: Point): Target | null {
    const p = svgPoint(point)
    return mode === 'branch' ? { kind: 'branch', from, to, point: p } : nearestWire(displayed, p)
  }
  function commit(resistance: number, target: Target | null, base: Circuit = circuit, id = `r${nextId.current++}`) {
    if (!target) { setError('Choose a wire or two junctions to connect.'); return }
    try {
      const next = place(base, target, resistance, id)
      const result = measure(next, voltage)
      if (!result.shorted && !Number.isFinite(result.current)) throw new Error('That value exceeds the numeric range. Try a larger resistance.')
      setCircuit(next); setSelected(id); setArmed(null); setHover(null); setError('')
      setMessage(`${f(resistance)} Ω connected ${target.kind === 'wire' ? 'at the chosen wire location' : `between ${nodes.get(target.from)} and ${nodes.get(target.to)}`}.`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to connect that resistor.') }
  }
  function deleteResistor(id: string) {
    const next = remove(circuit, id)
    setCircuit(next); if (selected === id) setSelected(null)
    setError(''); setMessage(parts(next).length ? 'Resistor removed. The remaining circuit has reconnected.' : 'No resistors remain. The circuit is open.')
  }
  function choose(resistance: number) {
    if (resistors.length >= LIMIT) { setError('Remove a resistor before adding another; this workbench holds five.'); return }
    setArmed(resistance); setError(''); setHover(null)
    setMessage(`${f(resistance)} Ω ready. Choose any wire dot, or connect two junctions and click a position for the new branch.`)
  }
  function startDrag(event: ReactPointerEvent<Element>, payload: Payload) {
    if (event.button !== 0 || dragRef.current || (event.target as Element).closest('button, input')) return
    if (payload.kind === 'new' && resistors.length >= LIMIT) { setError('Remove a resistor before adding another.'); return }
    if (payload.kind === 'move' && armed !== null) return
    event.currentTarget.setPointerCapture(event.pointerId)
    if (payload.kind === 'move') setSelected(payload.id)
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
    setHover(next.moved && inside(point) ? targetAt(point) : null)
    if (next.moved && next.payload.kind === 'move' && (point.x < 0 || point.y < 0 || point.x > window.innerWidth || point.y > window.innerHeight)) { deleteResistor(next.payload.id); clearDrag() }
  }
  function releaseDrag(event: ReactPointerEvent<Element>) {
    const current = dragRef.current
    if (!current) return
    if (current.moved) {
      const point = { x: event.clientX, y: event.clientY }
      if (inside(point)) {
        const target = targetAt(point)
        if (current.payload.kind === 'new') commit(current.payload.resistance, target)
        else { const id = current.payload.id; const part = resistors.find(r => r.id === id); if (part) commit(part.resistance, target, displayed, id) }
      } else if (current.payload.kind === 'move') deleteResistor(current.payload.id)
    }
    clearDrag()
  }
  const dragEvents = { onPointerMove: moveDrag, onPointerUp: releaseDrag, onPointerCancel: clearDrag, onLostPointerCapture: clearDrag }
  function endpoint(id: string) {
    setMode('branch')
    if (nextEndpoint === 'from') { setBranchFrom(id); setNextEndpoint('to'); setMessage(`${nodes.get(id) ?? 'New junction'} selected. Choose the other junction.`) }
    else { setBranchTo(id); setNextEndpoint('from'); setMessage(`Junctions selected. Click an open position on the board for the branch resistor.`) }
  }
  function wireClick(target: Extract<Target, { kind: 'wire' }>) {
    if (mode === 'branch') {
      try { const result = splitWire(circuit, target); setCircuit(result.circuit); endpoint(result.node); setError('') }
      catch (reason) { setError(reason instanceof Error ? reason.message : 'Choose a solid wire.') }
    } else if (armed !== null) commit(armed, target)
    else setMessage('Choose a resistor from the drawer, then click any wire dot.')
  }

  const controls = <>
    <section className="panel"><h2 className="h5 eyebrow">Parts drawer</h2><p className="muted">Drag a part to a wire, or use Place and click a connection dot.</p>
      <div className="ce-parts">{PRESETS.map(value => <div className="ce-part" key={value} onPointerDown={e => startDrag(e, { kind: 'new', resistance: value })} {...dragEvents}><span aria-hidden="true" className="ce-part-symbol">─▰─</span><strong>{f(value)} Ω</strong><button className="btn" disabled={resistors.length >= LIMIT} onClick={() => choose(value)} aria-label={`Choose ${value} ohm resistor`}>Place</button></div>)}</div>
      <form className="ce-custom" onSubmit={e => { e.preventDefault(); const value = resistanceValue(custom); if (value === null) setError('Enter a number from 0 to 100 Ω.'); else choose(value) }}>
        <label className="label" htmlFor="ce-resistance">Custom resistance (0–100 Ω)</label><div className="op-field__row"><input id="ce-resistance" type="number" min="0" max="100" step="any" value={custom} onChange={e => { setCustom(e.target.value); setError('') }} aria-invalid={!!error} /><button className="btn" disabled={resistors.length >= LIMIT}>Place</button></div>
      </form>{error && <p className="ce-error" role="alert">{error}</p>}<p className="helper-text">{resistors.length} / {LIMIT} parts. A 0 Ω part is an ideal link.</p>
    </section>
    <section className="panel ce-placement"><h2 className="h5 eyebrow">Connection</h2>
      <div className="ce-connection-options"><label><input type="radio" name="ce-connection" checked={mode === 'wire'} onChange={() => { setMode('wire'); setHover(null) }} /> Insert on a wire</label><label><input type="radio" name="ce-connection" checked={mode === 'branch'} onChange={() => { setMode('branch'); setHover(null) }} /> Join two junctions</label></div>
      {mode === 'branch' ? <><p>Choose any two junctions—even across several resistors. Drop the new part where its branch should appear.</p><label className="label" htmlFor="ce-from">First junction</label><select id="ce-from" value={from} onChange={e => setBranchFrom(e.target.value)}>{displayed.nodes.map(n => <option key={n.id} value={n.id}>{nodes.get(n.id)}</option>)}</select><label className="label" htmlFor="ce-to">Second junction</label><select id="ce-to" value={to} onChange={e => setBranchTo(e.target.value)}>{displayed.nodes.map(n => <option key={n.id} value={n.id}>{nodes.get(n.id)}</option>)}</select><p className="helper-text">Click labeled junctions, or click wire dots to create new junctions anywhere on a solid wire. No resistor needs to be placed first.</p>
        {armed !== null && <button className="btn" onClick={() => commit(armed, { kind: 'branch', from, to, point: { x: 440, y: 300 } })}>Place connecting branch</button>}
      </> : <p>All wire dots are available: top, bottom, sides, and existing branch wires. Click a dot after choosing a resistor.</p>}
      {component && <button className="btn ce-cancel" onClick={() => { setBranchFrom(component.from); setBranchTo(component.to); setMode('branch'); setHover(null); setMessage(`New branches will connect across ${names.get(component.id)}. Choose a part and its position.`) }}>Connect across {names.get(component.id)}</button>}
      {armed !== null && <><p><strong>{f(armed)} Ω ready to place</strong></p><button className="btn" onClick={() => { setArmed(null); setHover(null) }}>Cancel placement</button></>}
    </section>
    <section className="panel"><h2 className="h5 eyebrow">Battery</h2><form onSubmit={e => { e.preventDefault(); const value = positiveValue(voltageInput); if (value === null) { setVoltageError('Enter a positive battery voltage.'); return } const result = measure(circuit, value); if (!result.shorted && !Number.isFinite(result.current)) { setVoltageError('That voltage exceeds the numeric range.'); return } setVoltage(value); setVoltageError(''); setMessage(`Battery set to ${f(value)} V.`) }}><label className="label" htmlFor="ce-voltage">Voltage (V)</label><div className="op-field__row"><input id="ce-voltage" type="number" step="any" value={voltageInput} onChange={e => { setVoltageInput(e.target.value); setVoltageError('') }} aria-invalid={!!voltageError} /><button className="btn">Apply</button></div></form>{voltageError && <p className="ce-error" role="alert">{voltageError}</p>}</section>
  </>
  const info = <>
    <section className="panel"><h2 className="h5 eyebrow">Circuit measurements</h2><MetricsDisplay metrics={[{ label: 'Equivalent resistance', value: `${f(readings.resistance)} Ω` }, { label: 'Total current', value: readings.shorted ? 'No finite solution' : `${f(readings.current)} A` }]} />{readings.shorted && <p className="ce-error">Short circuit: a zero-ohm path joins the battery terminals.</p>}{readings.current === 0 && <p>Open circuit · no current</p>}</section>
    <section className="panel"><h2 className="h5 eyebrow">{component ? names.get(component.id) : 'Inspect a resistor'}</h2>{component ? <dl className="ce-readings"><div><dt>Resistance</dt><dd>{f(component.resistance)} Ω</dd></div><div><dt>Voltage drop</dt><dd>{component.voltage === null ? 'Indeterminate' : `${f(component.voltage)} V`}</dd></div><div><dt>Current</dt><dd>{component.current === null ? 'Indeterminate' : `${f(component.current)} A`}</dd></div></dl> : <p>Select a resistor to inspect it.</p>}</section>
    <section className="panel ce-explanation"><h2 className="h5 eyebrow">Follow the junctions</h2><p>Wires join only at labeled dots. A crossing with a gap is not a junction.</p><p>Connect a new branch between any two junctions. The result depends on the connections, regardless of which resistor you placed first.</p><p className="helper-text">Drag a resistor off the board to remove it. Keyboard users can focus a resistor and press Delete.</p></section>
  </>

  function renderPart(part: Resistor) {
    const p = position(part)
    return <g key={part.id} transform={`translate(${p.x} ${p.y})`} style={part.id === movingId ? { opacity: 0 } : undefined} className={`ce-resistor ${selected === part.id ? 'ce-resistor--selected' : ''}`} role="button" tabIndex={0} aria-label={`${names.get(part.id)}, ${f(part.resistance)} ohms. Drag to move or press Delete to remove.`} aria-pressed={selected === part.id} onPointerDown={e => startDrag(e, { kind: 'move', id: part.id })} {...dragEvents} onClick={e => { e.stopPropagation(); setSelected(part.id) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(part.id) } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteResistor(part.id) } }}>
      <g transform={p.vertical ? 'rotate(90)' : undefined}><rect className="ce-resistor-body" x={-p.length / 2} y="-15" width={p.length} height="30" /><path d={`M ${-p.length / 4} -14 V 14 M ${p.length / 4} -14 V 14`} className="ce-bands" /></g>
      <text x={p.vertical ? 35 : 0} y={p.vertical ? -8 : -29} textAnchor={p.vertical ? 'start' : 'middle'} className="ce-svg-label">{names.get(part.id)}</text><text x={p.vertical ? 35 : 0} y={p.vertical ? 20 : 44} textAnchor={p.vertical ? 'start' : 'middle'} className="ce-svg-label">{f(part.resistance)} Ω</text>
    </g>
  }
  return <main className="page ce-page"><div className="container container--wide"><Link className="back-link" to="/physics">Physics widgets</Link><header className="ce-heading"><div><p className="eyebrow">Electricity · Interactive workbench</p><h1 className="h1">Circuit Explorer</h1><p className="lead">Every wire. Every junction. Your circuit.</p></div><button className="btn" onClick={() => { setCircuit(initialCircuit()); setSelected('r1'); setVoltage(9); setVoltageInput('9'); setError(''); setVoltageError(''); setArmed(null); setMode('wire'); setBranchFrom('a'); setBranchTo('b'); setNextEndpoint('from'); clearDrag(); setMessage('Reset to a 9 V battery and one 10 Ω resistor.') }}>Reset circuit</button></header>
    <WidgetShell controls={controls} info={info} className="ce-shell">
      <section className="panel ce-board-panel"><div className="ce-board-heading"><h2 className="h5 eyebrow">Your circuit</h2><span className="ce-live">{readings.shorted ? 'Short circuit' : readings.current === 0 ? 'Circuit open' : 'Circuit connected'}</span></div>
        <div ref={boardRef} className={`ce-board ${placementActive ? 'ce-board--placing' : ''}`}><svg ref={svgRef} viewBox={`0 0 ${drawing.viewWidth} ${drawing.viewHeight}`} style={{ minWidth: Math.max(700, drawing.viewWidth * .85) }} role="group" aria-label={`Circuit with ${resistors.length} resistors. Connection points on every wire.`} onPointerMove={e => { if (armed !== null) setHover(targetAt({ x: e.clientX, y: e.clientY })) }} onPointerLeave={() => { if (!dragRef.current) setHover(null) }} onClick={e => { if (armed !== null && !dragRef.current?.moved) commit(armed, targetAt({ x: e.clientX, y: e.clientY })) }}>
          <title>Place on any side of the circuit or join any two labeled junctions</title>
          {displayed.edges.map(edge => {
            const d = edge.points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ')
            return edge.kind === 'gap' ? <path key={edge.id} d={d} className="ce-open-wire" /> : <g key={edge.id}><path d={d} className="ce-wire-halo" /><path d={d} className="ce-wire" />{edge.kind === 'wire' && <path d={d} className="ce-wire-hit" onClick={e => { e.stopPropagation(); wireClick({ kind: 'wire', edge: edge.id, point: svgPoint({ x: e.clientX, y: e.clientY }) }) }} />}</g>
          })}
          <path d="M 80 240 V 267 M 80 293 V 320" className="ce-wire" /><path d="M 55 267 H 105 M 65 293 H 95" className="ce-battery" /><text x="30" y="252" className="ce-svg-label">+</text><text x="30" y="315" className="ce-svg-label">−</text><text x="24" y="360" className="ce-svg-label">{f(voltage)} V</text>
          {sites.map((site, i) => <g key={`${site.edge}-${i}`} className={`ce-wire-site ${placementActive && mode === 'wire' ? 'ce-wire-site--active' : ''}`} role="button" tabIndex={0} aria-label={`${mode === 'branch' ? 'Add junction on' : 'Insert on'} wire ${i + 1}`} transform={`translate(${site.point.x} ${site.point.y})`} onClick={e => { e.stopPropagation(); wireClick(site) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wireClick(site) } }}><circle r="18" className="ce-hit-target" /><circle r="6" className="ce-site-dot" /><title>{mode === 'branch' ? 'Create a branch junction on this wire' : 'Insert a resistor on this wire'}</title></g>)}
          {displayed.nodes.map(n => <g key={n.id} className={`ce-junction ${mode === 'branch' && (from === n.id || to === n.id) ? 'ce-junction--selected' : ''}`} transform={`translate(${n.x} ${n.y})`} role="button" tabIndex={0} aria-label={`Junction ${nodes.get(n.id)}`} onClick={e => { e.stopPropagation(); endpoint(n.id) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); endpoint(n.id) } }}><circle r="14" className="ce-hit-target" /><circle r="5" className="ce-junction-dot" /><text x="10" y="-12" className="ce-junction-label">{nodes.get(n.id)}</text></g>)}
          {renderedParts.map(renderPart)}
          {hover && placementActive && <g className="ce-placement-preview" transform={`translate(${hover.point.x} ${hover.point.y})`}><rect x="-42" y="-19" width="84" height="38" /><text textAnchor="middle" y="6">{hover.kind === 'wire' ? 'Insert' : 'Branch'}</text></g>}
        </svg></div><p className="ce-status" role="status">{message}</p><div className="ce-installed" aria-label="Installed resistors">{resistors.map(r => <button key={r.id} className={`btn ${selected === r.id ? 'ce-selected' : ''}`} aria-pressed={selected === r.id} onClick={() => setSelected(r.id)} onKeyDown={e => { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteResistor(r.id) } }}>{names.get(r.id)} · {f(r.resistance)} Ω</button>)}</div><p className="helper-text">In wire mode, hollow dots insert resistors. In junction mode, they create branch endpoints. Labeled solid dots are existing junctions. Scroll the workbench to reach every side.</p>
      </section>
      <Calculations circuit={circuit} voltage={voltage} names={names} />
    </WidgetShell><p className="ce-model-note muted">Ideal components. Heating and battery limits are not modeled.</p>
    {drag?.moved && <div className="ce-drag-preview" aria-hidden="true" style={{ left: drag.point.x, top: drag.point.y }}>─▰─ {f(draggedPart)} Ω{drag.payload.kind === 'move' && !inside(drag.point) ? ' · Release to delete' : ''}</div>}
  </div></main>
}
