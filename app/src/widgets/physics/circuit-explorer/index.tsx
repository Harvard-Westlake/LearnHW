import { useRef, useState, type DragEvent, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { MetricsDisplay, WidgetShell } from '../../../components/widget'
import { format as f, measure, positiveValue, type Mode, type Resistor } from './model'
import './style.css'

const PRESETS = [100, 220, 470, 1000]
const LIMIT = 5
type Prediction = { choice: 'increase' | 'decrease'; before: number; mode: Mode }

export default function CircuitExplorer() {
  const [mode, setMode] = useState<Mode>('series')
  const [resistors, setResistors] = useState<Resistor[]>([{ id: 1, resistance: 100 }])
  const [selected, setSelected] = useState<number | null>(1)
  const [voltage, setVoltage] = useState(9)
  const [voltageInput, setVoltageInput] = useState('9')
  const [custom, setCustom] = useState('330')
  const [error, setError] = useState('')
  const [voltageError, setVoltageError] = useState('')
  const [message, setMessage] = useState('Start with one resistor. Add another and watch what changes.')
  const [muted, setMuted] = useState(false)
  const [prediction, setPrediction] = useState<Prediction | null>(null)
  const [feedback, setFeedback] = useState('')
  const [dragging, setDragging] = useState<'new' | 'installed' | null>(null)
  const [pointerDrag, setPointerDrag] = useState<{ id: number; x: number; y: number; startX: number; startY: number; moved: boolean } | null>(null)
  const trashRef = useRef<HTMLElement | null>(null)
  const nextId = useRef(2)
  const audio = useRef<AudioContext | null>(null)
  const readings = measure(mode, resistors, voltage)
  const component = readings.components.find(r => r.id === selected)

  function clickSound() {
    if (muted) return
    try {
      const context = audio.current ?? new AudioContext()
      audio.current = context
      void context.resume().catch(() => {})
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'square'
      oscillator.frequency.setValueAtTime(700, context.currentTime)
      oscillator.frequency.exponentialRampToValueAtTime(180, context.currentTime + .045)
      gain.gain.setValueAtTime(.035, context.currentTime)
      gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .055)
      oscillator.connect(gain).connect(context.destination)
      oscillator.start()
      oscillator.stop(context.currentTime + .06)
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() }
    } catch { /* Audio is optional; the circuit still updates. */ }
  }

  function add(resistance: number) {
    if (resistors.length >= LIMIT) { setError('This workbench holds up to five resistors. Remove one first.'); return }
    if (!Number.isFinite(resistance) || resistance <= 0) { setError('Enter a positive resistance in ohms.'); return }
    const next = [...resistors, { id: nextId.current++, resistance }]
    const result = measure(mode, next, voltage)
    if (!Number.isFinite(result.current) || !Number.isFinite(result.resistance) || result.resistance <= 0) {
      setError('That value exceeds the simulation’s numeric range. Try a less extreme resistance.'); return
    }
    setResistors(next)
    setSelected(next[next.length - 1].id)
    setError('')
    setMessage(`Snapped in ${f(resistance)} Ω. Total resistance is now ${f(result.resistance)} Ω.`)
    if (prediction) {
      const direction = result.resistance > prediction.before ? 'increase' : 'decrease'
      setFeedback(`${prediction.choice === direction ? 'Correct!' : 'Take another look.'} Resistance went from ${f(prediction.before)} Ω to ${f(result.resistance)} Ω. ${mode === 'series' ? 'Another resistor adds opposition along the same path.' : 'Another branch gives current an additional path.'}`)
      setPrediction(null)
    }
    clickSound()
  }

  function remove(id: number) {
    setResistors(resistors.filter(r => r.id !== id))
    if (selected === id) setSelected(null)
    setPrediction(null)
    setFeedback('')
    setError('')
    setMessage(resistors.length === 1 ? 'The circuit is open: no complete path, so no current flows.' : 'Resistor removed. The wires have reconnected automatically.')
  }

  function reset() {
    const id = nextId.current++
    setResistors([{ id, resistance: 100 }]); setSelected(id)
    setVoltage(9); setVoltageInput('9'); setVoltageError(''); setError('')
    setPrediction(null); setFeedback(''); setMessage('Reset to a 9 V battery and one 100 Ω resistor.')
  }

  function changeMode(next: Mode) {
    if (next === mode) return
    const result = measure(next, resistors, voltage)
    if (resistors.length && (!Number.isFinite(result.resistance) || !Number.isFinite(result.current) || result.resistance <= 0)) {
      setError('These values exceed the numeric range in that mode. Use less extreme resistor values first.'); return
    }
    setMode(next); setPrediction(null); setFeedback(''); setError('')
    setMessage(`Switched to ${next}. Your resistors are now connected ${next === 'series' ? 'along one path' : 'on separate branches'}.`)
  }

  function beginDrag(event: DragEvent, value: { resistance: number } | { id: number }) {
    event.dataTransfer.setData('application/x-circuit-resistor', JSON.stringify(value))
    event.dataTransfer.effectAllowed = 'id' in value ? 'move' : 'copy'
    setDragging('id' in value ? 'installed' : 'new')
  }

  function drop(event: DragEvent, trash = false) {
    event.preventDefault(); setDragging(null)
    try {
      const data = JSON.parse(event.dataTransfer.getData('application/x-circuit-resistor'))
      if (trash && typeof data.id === 'number' && resistors.some(r => r.id === data.id)) remove(data.id)
      else if (!trash && typeof data.resistance === 'number') add(data.resistance)
    } catch { /* Ignore unrelated dragged items. */ }
  }

  function dropOnBoard(event: DragEvent<HTMLDivElement>) {
    const slot = event.currentTarget.querySelector('.ce-slot')?.getBoundingClientRect()
    if (slot && event.clientX >= slot.left && event.clientX <= slot.right && event.clientY >= slot.top && event.clientY <= slot.bottom) drop(event)
    else {
      event.preventDefault(); setDragging(null)
      setMessage(resistors.length >= LIMIT ? 'The workbench is full. Remove a resistor before adding another.' : 'Drop the resistor inside the marked slot to connect it.')
    }
  }

  function addCustom() {
    const value = positiveValue(custom)
    if (value === null) { setError('Enter a positive number in ohms, such as 330. Empty, zero, and negative values are not allowed.'); return }
    add(value)
  }

  function moveResistor(event: PointerEvent<SVGGElement>) {
    if (!pointerDrag) return
    const moved = pointerDrag.moved || Math.hypot(event.clientX - pointerDrag.startX, event.clientY - pointerDrag.startY) > 8
    setPointerDrag({ ...pointerDrag, x: event.clientX, y: event.clientY, moved })
    if (moved) setDragging('installed')
  }

  function releaseResistor(event: PointerEvent<SVGGElement>) {
    if (!pointerDrag) return
    const bounds = trashRef.current?.getBoundingClientRect()
    if (pointerDrag.moved && bounds && event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom) remove(pointerDrag.id)
    setPointerDrag(null); setDragging(null)
  }

  const controls = <>
    <section className="panel"><h2 className="h5 eyebrow">Parts drawer</h2>
      <p className="muted">Drag a resistor to a marked slot, or use Add.</p>
      <div className="ce-parts">{PRESETS.map(value => <div className="ce-part" key={value} draggable onDragStart={e => beginDrag(e, { resistance: value })} onDragEnd={() => setDragging(null)}>
        <span aria-hidden="true" className="ce-part-symbol">─▰─</span><strong>{f(value)} Ω</strong>
        <button className="btn btn--sm" disabled={resistors.length >= LIMIT} aria-label={`Add ${value} ohm resistor`} onClick={() => add(value)}>Add</button>
      </div>)}</div>
      <form className="ce-custom" onSubmit={e => { e.preventDefault(); addCustom() }}>
        <label className="label" htmlFor="ce-resistance">Custom resistance (Ω)</label>
        <div className="op-field__row"><input id="ce-resistance" type="number" step="any" value={custom} onChange={e => { setCustom(e.target.value); setError('') }} aria-invalid={!!error} aria-describedby={error ? 'ce-error' : undefined} />
          <button className="btn" disabled={resistors.length >= LIMIT}>Add</button></div>
      </form>
      {error && <p className="ce-error" id="ce-error" role="alert">{error}</p>}
      <p className="helper-text">{resistors.length} / {LIMIT} resistors installed</p>
    </section>
    <section className="panel"><h2 className="h5 eyebrow">Battery</h2>
      <form onSubmit={e => {
        e.preventDefault()
        const value = positiveValue(voltageInput)
        if (value === null) { setVoltageError('Enter a positive battery voltage.'); return }
        const result = measure(mode, resistors, value)
        if (!Number.isFinite(result.current)) { setVoltageError('That voltage exceeds the simulation’s numeric range.'); return }
        setVoltage(value); setVoltageError(''); setMessage(`Battery set to ${f(value)} V.`)
      }}><label className="label" htmlFor="ce-voltage">Battery voltage (V)</label>
        <div className="op-field__row"><input id="ce-voltage" type="number" step="any" value={voltageInput} onChange={e => { setVoltageInput(e.target.value); setVoltageError('') }} aria-invalid={!!voltageError} aria-describedby={voltageError ? 'ce-voltage-error' : undefined} /><button className="btn">Apply</button></div>
      </form>{voltageError && <p id="ce-voltage-error" className="ce-error" role="alert">{voltageError}</p>}
    </section>
    <section ref={trashRef} className={`ce-trash ${dragging === 'installed' ? 'ce-trash--ready' : ''}`} onDragOver={e => e.preventDefault()} onDrop={e => drop(e, true)}>
      <span aria-hidden="true">▤</span><strong>Remove a resistor</strong><p>Drop it here, or select it and use Delete.</p>
      <button className="btn" disabled={!component} onClick={() => component && remove(component.id)}>Delete selected resistor</button>
    </section>
  </>

  const info = <>
    <section className="panel"><h2 className="h5 eyebrow">Circuit measurements</h2>
      <MetricsDisplay metrics={[{ label: 'Equivalent resistance', value: `${f(readings.resistance)} Ω` }, { label: 'Total current', value: `${f(readings.current)} A` }]} />
      {!resistors.length && <p className="ce-open">Open circuit · no current</p>}
    </section>
    <section className="panel"><h2 className="h5 eyebrow">{component ? `Resistor R${resistors.findIndex(r => r.id === component.id) + 1}` : 'Inspect a resistor'}</h2>
      {component ? <dl className="ce-readings"><div><dt>Resistance</dt><dd>{f(component.resistance)} Ω</dd></div><div><dt>Voltage drop</dt><dd>{f(component.voltage)} V</dd></div><div><dt>{mode === 'parallel' ? 'Branch current' : 'Current'}</dt><dd>{f(component.current)} A</dd></div></dl> : <p className="muted">Select a resistor in the diagram or the list to see its measurements.</p>}
    </section>
    <section className="panel ce-explanation"><h2 className="h5 eyebrow">{mode === 'series' ? 'One path, more opposition' : 'More paths, less opposition'}</h2>
      <p>{mode === 'series' ? 'Every resistor carries the same current. Adding a resistor increases total resistance, so the current from the fixed battery decreases.' : 'Each branch has the full battery voltage. Adding a branch gives current another path, increasing total current and decreasing equivalent resistance.'}</p>
      {!!resistors.length && <p className="ce-equation">{mode === 'series'
        ? `${readings.components.map(r => f(r.voltage)).join(' + ')} = ${f(voltage)} V`
        : `${readings.components.map(r => f(r.current)).join(' + ')} = ${f(readings.current)} A`}</p>}
      <p className="helper-text">{mode === 'series' ? 'Loop rule: voltage drops add to the battery voltage.' : 'Junction rule: branch currents add to the total current.'} Values shown are rounded.</p>
    </section>
  </>

  return <main className="page ce-page"><div className="container container--wide">
    <Link className="back-link" to="/physics">Physics widgets</Link>
    <header className="ce-heading"><div><p className="eyebrow">Electricity · Interactive workbench</p><h1 className="h1">Circuit Explorer</h1>
      <p className="lead">Why does one more resistor change everything?</p></div><div className="ce-toolbar">
        <button className="btn" aria-pressed={muted} onClick={() => setMuted(!muted)}>{muted ? 'Sound off' : 'Sound on'}</button>
        <button className="btn" onClick={reset}>Reset circuit</button></div></header>
    <div className="ce-modes" role="group" aria-label="Circuit connection mode">{(['series', 'parallel'] as const).map(value => <button key={value} className={`btn ${mode === value ? 'ce-mode--active' : ''}`} aria-pressed={mode === value} onClick={() => changeMode(value)}>{value === 'series' ? 'Series' : 'Parallel'}</button>)}</div>
    <WidgetShell controls={controls} info={info} className="ce-shell">
      <section className="panel ce-board-panel"><div className="ce-board-heading"><h2 className="h5 eyebrow">{mode === 'series' ? 'A single current path' : 'Independent current paths'}</h2><span className="ce-live">{resistors.length ? 'Circuit closed' : 'Circuit open'}</span></div>
        <div className={`ce-board ${dragging === 'new' ? 'ce-board--dropping' : ''}`} onDragOver={e => { if (dragging === 'new') e.preventDefault() }} onDrop={dropOnBoard}>
          <svg viewBox="0 0 720 500" role="group" aria-label={`${mode} circuit with ${resistors.length} resistors and a ${f(voltage)} volt battery`}>
            <title>{mode === 'series' ? 'Resistors connected along one rectangular loop' : 'Resistors connected across two battery rails'}</title>
            <g className="ce-wire"><path d={mode === 'series' ? 'M 80 235 V 90 H 640 V 410 H 80 V 275' : 'M 80 235 V 65 H 180 V 435 M 80 275 V 465 H 640 V 65'} />
              <path d="M 54 244 H 106 M 65 266 H 95" className="ce-battery" /></g>
            <text x="25" y="225" className="ce-svg-label">+</text><text x="25" y="285" className="ce-svg-label">−</text>
            <text x="25" y="325" className="ce-svg-label">{f(voltage)} V</text>
            {!resistors.length && <>{mode === 'series' && <><path d="M 270 90 H 430" className="ce-erase" />
              <path d="M 270 90 H 300 M 400 90 H 430 M 300 90 L 385 45" className="ce-wire" /></>}
              <text x="360" y="250" textAnchor="middle" className="ce-svg-label">Open circuit</text><text x="360" y="280" textAnchor="middle" className="ce-svg-note">Add a resistor to complete the path.</text></>}
            {resistors.map((r, index) => {
              const x = mode === 'series' ? resistors.length === 1 ? 390 : 200 + index * (380 / (resistors.length - 1)) : 410
              const y = mode === 'series' ? 90 : resistors.length === 1 ? 250 : 90 + index * (320 / (resistors.length - 1))
              return <g key={r.id} className={`ce-resistor ${r.id === selected ? 'ce-resistor--selected' : ''}`} role="button" tabIndex={0} aria-label={`Select resistor R${index + 1}, ${f(r.resistance)} ohms`} aria-pressed={r.id === selected} onClick={() => setSelected(r.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(r.id) } }}
                onPointerDown={e => { if (e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); setSelected(r.id); setPointerDrag({ id: r.id, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moved: false }) }} onPointerMove={moveResistor} onPointerUp={releaseResistor} onPointerCancel={() => { setPointerDrag(null); setDragging(null) }}>
                {mode === 'parallel' && <path d={`M 180 ${y} H 640`} className="ce-wire" />}
                <path d={`M ${x - 39} ${y} H ${x + 39}`} className="ce-erase" />
                <rect className="ce-resistor-body" x={x - 37} y={y - 17} width="74" height="34" />
                <path d={`M ${x - 20} ${y - 16} V ${y + 16} M ${x + 20} ${y - 16} V ${y + 16}`} className="ce-bands" />
                <text x={x} y={y - 29} textAnchor="middle" className="ce-svg-label">R{index + 1}</text>
                <text x={x} y={y + 43} textAnchor="middle" className="ce-svg-label">{f(r.resistance)} Ω</text>
                {mode === 'parallel' && <><circle cx="180" cy={y} r="5" className="ce-node" /><circle cx="640" cy={y} r="5" className="ce-node" /></>}
              </g>
            })}
            {resistors.length < LIMIT && <g className="ce-slot" transform={`translate(${mode === 'series' ? 360 : 410} ${mode === 'series' ? 340 : resistors.length ? 35 : 340})`}><rect x="-78" y="-24" width="156" height="48" /><text textAnchor="middle" y="6">+ Drop resistor</text></g>}
          </svg>
        </div>
        <p className="ce-status" role="status">{message}</p>
        <div className="ce-installed" aria-label="Installed resistors">{resistors.map((r, i) => <div draggable onDragStart={e => beginDrag(e, { id: r.id })} onDragEnd={() => setDragging(null)} key={r.id}>
          <button className={`btn ${selected === r.id ? 'ce-selected' : ''}`} aria-pressed={selected === r.id} onClick={() => setSelected(r.id)}>R{i + 1} · {f(r.resistance)} Ω</button>
        </div>)}</div>
        <p className="helper-text">Select a component to inspect it. Drag the resistor or its labeled chip to the remove area to take it out.</p>
      </section>
      <section className="panel ce-prediction"><h2 className="h5 eyebrow">Predict, then try</h2><p>If you add another resistor, will total resistance increase or decrease?</p>
        <div className="ce-toolbar">{(['increase', 'decrease'] as const).map(choice => <button key={choice} className={`btn ${prediction?.choice === choice ? 'ce-selected' : ''}`} disabled={!resistors.length || resistors.length >= LIMIT} aria-pressed={prediction?.choice === choice} onClick={() => { setPrediction({ choice, before: readings.resistance, mode }); setFeedback('') }}>{choice === 'increase' ? 'Increase' : 'Decrease'}</button>)}</div>
        <p role="status">{prediction ? 'Prediction saved. Add a resistor from the parts drawer to test it.' : feedback || (resistors.length === 0 ? 'Add a starting resistor before making a prediction.' : resistors.length === LIMIT ? 'Remove a resistor to make room for your next prediction.' : 'Choose an answer, then add a resistor.')}</p>
      </section>
      <details className="panel ce-calculations"><summary>Show the calculations</summary>
        {resistors.length ? <div className="ce-formulas">
          <p>{mode === 'series' ? `R_total = ${resistors.map(r => f(r.resistance)).join(' + ')} = ${f(readings.resistance)} Ω` : `1 / R_total = ${resistors.map(r => `1/${f(r.resistance)}`).join(' + ')} (1/Ω); R_total = ${f(readings.resistance)} Ω`}</p>
          <p>I_total = V_battery / R_total = {f(voltage)} / {f(readings.resistance)} = {f(readings.current)} A</p>
          {readings.components.map((r, i) => <p key={r.id}>{mode === 'series' ? `V_R${i + 1} = I_total × R${i + 1} = ${f(readings.current)} × ${f(r.resistance)} = ${f(r.voltage)} V` : `I_R${i + 1} = V_battery / R${i + 1} = ${f(voltage)} / ${f(r.resistance)} = ${f(r.current)} A`}</p>)}
        </div> : <p>No complete conducting path: R_total = ∞ Ω and I_total = 0 A.</p>}
      </details>
    </WidgetShell>
    <p className="ce-model-note muted">Ideal wires, resistors, and battery. This simulation does not model heating, battery limits, or component failure.</p>
    {pointerDrag?.moved && <div className="ce-drag-preview" aria-hidden="true" style={{ left: pointerDrag.x, top: pointerDrag.y }}>─▰─ {f(resistors.find(r => r.id === pointerDrag.id)?.resistance ?? 0)} Ω</div>}
  </div></main>
}
