import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { MODEL_LABELS, sizeOf } from './exploration'
import { automaticAxes, formatNumber, graphBranches, graphSelection, keyboardDistance, peakField, type GraphAxes } from './graph'
import { calculate, shellBoundaryLimits, type Distribution } from './physics'

type Props = {
  model: Distribution; distance: number; error?: string
  lockedAxes: GraphAxes | null
  onLock: (axes: GraphAxes | null) => void
  onSelect: (distance: number) => void
}

export default function FieldGraph({ model, distance, error, lockedAxes, onLock, onSelect }: Props) {
  const id = useId()
  const host = useRef<HTMLDivElement>(null)
  const gesture = useRef<{ x: number; y: number; dragging: boolean } | null>(null)
  const [width, setWidth] = useState(600)
  // Reflow plot coordinates, rather than scaling text with the entire SVG.
  // Axes remain legible and touch selection covers the full visible plot.
  useEffect(() => {
    const element = host.current!
    const observer = new ResizeObserver(() => setWidth(Math.max(1, element.clientWidth)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const PLOT = { left: 90, right: Math.max(110, width - 20), top: 35, bottom: 205 }
  const axes = lockedAxes ?? automaticAxes(model, distance)
  const field = calculate(model, distance).fieldMagnitude
  const boundary = sizeOf(model)
  const x = (value: number) => PLOT.left + value / axes.distance * (PLOT.right - PLOT.left)
  // Clamp far overflow before constructing SVG coordinates; the clip path hides it.
  const y = (value: number) => PLOT.bottom - Math.min(2, value / axes.field) * (PLOT.bottom - PLOT.top)
  const branches = graphBranches(model, axes)
  const offscreen = distance > axes.distance || peakField(model) > axes.field || boundary > axes.distance
  const origin = model.kind === 'slab' ? 'midplane' : model.kind === 'solid-cylinder' ? 'axis' : 'center'

  function selectPointer(event: PointerEvent<SVGSVGElement>) {
    const matrix = event.currentTarget.getScreenCTM()
    if (!matrix) return
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    onSelect(graphSelection((point.x - PLOT.left) / (PLOT.right - PLOT.left), axes))
  }


  // Defer touch selection until a tap ends or a horizontal drag is clear. A
  // vertical swipe can then scroll the page without changing the observation.
  function startPointer(event: PointerEvent<SVGSVGElement>) {
    if (event.button !== 0) return
    gesture.current = { x: event.clientX, y: event.clientY, dragging: false }
    event.currentTarget.setPointerCapture(event.pointerId)
    if (event.pointerType !== 'touch') selectPointer(event)
  }

  function movePointer(event: PointerEvent<SVGSVGElement>) {
    const start = gesture.current
    if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    const dx = Math.abs(event.clientX - start.x), dy = Math.abs(event.clientY - start.y)
    if (dx > 5 && dx > dy) start.dragging = true
    if (event.pointerType !== 'touch' || start.dragging) selectPointer(event)
  }

  function endPointer(event: PointerEvent<SVGSVGElement>) {
    const start = gesture.current
    if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    if (event.pointerType === 'touch' && !start.dragging
      && Math.hypot(event.clientX - start.x, event.clientY - start.y) <= 5) selectPointer(event)
    gesture.current = null
    event.currentTarget.releasePointerCapture(event.pointerId)
  }

  function selectKey(event: KeyboardEvent<SVGSVGElement>) {
    const next = keyboardDistance(model, distance, event.key)
    if (next === null) return
    event.preventDefault()
    onSelect(next)
  }

  return (
    <section className="panel graph-panel" aria-labelledby={`${id}-heading`}>
      <div className="panel-head"><h2 id={`${id}-heading`} data-step="3">Field magnitude vs. distance</h2></div>
      <p className="small" id={`${id}-help`}>Select or drag to set distance. Arrow keys: 0.01 m; Page Up/Down: 0.1 m; Home/End: 0/15 m. Drag horizontally to select; swipe vertically to scroll the page.</p>
      {model.kind === 'spherical-shell' && <p className="small">Distance keys skip the undefined shell boundary.</p>}
      <div ref={host}>
      <svg className="graph" viewBox={`0 0 ${width} 270`} role="slider" tabIndex={0}
        aria-label={`Observation distance from ${origin}`} aria-describedby={`${id}-help ${id}-status`}
        aria-valuemin={0} aria-valuemax={15} aria-valuenow={distance} aria-valuetext={`${distance} m; field ${formatNumber(field)} N/C`}
        onKeyDown={selectKey}
        onPointerDown={startPointer} onPointerMove={movePointer} onPointerUp={endPointer}
        onPointerCancel={() => { gesture.current = null }}>
        <title>{MODEL_LABELS[model.kind]}: field magnitude against distance</title>
        <defs><clipPath id={`${id}-clip`}><rect x={PLOT.left} y={PLOT.top} width={PLOT.right - PLOT.left} height={PLOT.bottom - PLOT.top + 2} /></clipPath></defs>
        {[0, 0.5, 1].map(fraction => <g key={fraction}>
          <path d={`M${PLOT.left} ${y(fraction * axes.field)}H${PLOT.right}`} stroke="black" strokeOpacity=".1" />
          <text x={PLOT.left - 8} y={y(fraction * axes.field) + 5} textAnchor="end">{formatNumber(fraction * axes.field)}</text>
          <text x={x(fraction * axes.distance)} y="228" textAnchor="middle">{formatNumber(fraction * axes.distance)}</text>
        </g>)}
        <path d={`M${PLOT.left} ${PLOT.top}V${PLOT.bottom}H${PLOT.right}`} fill="none" stroke="black" />
        <text x="10" y="19">E (N/C)</text>
        <text x={width / 2} y="256" textAnchor="middle">Distance from {origin} (m)</text>
        <g clipPath={`url(#${id}-clip)`}>
          <path d={`M${x(boundary)} ${PLOT.top}V${PLOT.bottom}`} stroke="black" strokeDasharray="5 5" />
          {branches.map((branch, index) => <path key={index} data-field-branch={index}
            d={branch.map((point, i) => `${i === 0 ? 'M' : 'L'}${x(point.distance)},${y(point.field)}`).join(' ')}
            fill="none" stroke="#539ADC" strokeWidth="3" />)}
          {model.kind === 'spherical-shell' && [0, shellBoundaryLimits(model).outside.fieldMagnitude].map((limit, index) =>
            <circle key={index} cx={x(boundary)} cy={y(limit)} r="4" fill="white" stroke="#539ADC" strokeWidth="2" />)}
          <path d={`M${x(distance)} ${y(field)}V${PLOT.bottom}`} stroke="#EDA300" strokeDasharray="4 4" />
          <circle cx={x(distance)} cy={y(field)} r="5" fill="#EDA300" stroke="black" strokeWidth="1.5" />
        </g>
      </svg>
      </div>
      <div className="legend">
        <span><i className="line" aria-hidden="true" />Field magnitude</span>
        <span>● Gold point: observation</span>
        <span>Dashed black: material boundary ({formatNumber(boundary)} m)</span>
      </div>
      <p className="small">Observation: r = {formatNumber(distance)} m; E = {formatNumber(field)} N/C.</p>
      {model.kind === 'spherical-shell' && <p className="small">Open circles show the shell’s one-sided limits; the field at the shell is undefined.</p>}
      <div className="graph-tools">
        <label className="check"><input type="checkbox" checked={lockedAxes !== null} onChange={event => onLock(event.target.checked ? axes : null)} />Lock axes</label>
        <button onClick={() => onLock(null)}>Fit graph</button>
      </div>
      <p className="small graph-status" id={`${id}-status`} role="status">{error ?? (offscreen ? 'Values extend beyond the locked axes and are clipped. Choose Fit graph to show all values.' : lockedAxes ? 'Axes locked.' : 'Axes scale automatically.')}</p>
    </section>
  )
}
