import { useId } from 'react'
import { HISTORY_SECONDS, type Sample } from './model'
import PidExplanation from './PidExplanation'

export interface PlotEvent {
  time: number
  label: string
}

type TraceKey = 'target' | 'angle' | 'p' | 'i' | 'd' | 'motor' | 'velocity' | 'gravity'
type Trace = { key: TraceKey; label: string; dash?: string }

const charts: { title: string; units: string; minimum: number; traces: Trace[] }[] = [
  { title: 'Angle', units: '°', minimum: 50, traces: [
    { key: 'target', label: 'Target', dash: '5 4' }, { key: 'angle', label: 'Actual angle' },
  ] },
  { title: 'Motor torque', units: 'N·m', minimum: 2, traces: [
    { key: 'p', label: 'P', dash: '6 3' }, { key: 'i', label: 'I', dash: '2 3' },
    { key: 'd', label: 'D', dash: '9 3 2 3' }, { key: 'motor', label: 'Motor command' },
  ] },
  { title: 'Angular velocity', units: '°/s', minimum: 60, traces: [{ key: 'velocity', label: 'Angular velocity' }] },
  { title: 'Torque needed to counter gravity', units: 'N·m', minimum: 2, traces: [{ key: 'gravity', label: 'Holding torque' }] },
]

const axisNumber = new Intl.NumberFormat('en', { maximumFractionDigits: 1, notation: 'compact' })

/** Build a trace path, starting a new segment where a PID term is unavailable. */
function tracePath(samples: Sample[], key: TraceKey, x: (time: number) => number, y: (value: number) => number) {
  let connected = false
  let path = ''
  for (const sample of samples) {
    const value = sample[key]
    if (value === null) {
      connected = false
      continue
    }
    const px = x(sample.time).toFixed(2)
    const py = y(value).toFixed(2)
    if (!connected) path += `M${px},${py}`
    else if (key === 'target') path += `H${px}V${py}`
    else path += `L${px},${py}`
    connected = true
  }
  return path
}

/** Render plots on a common time window with signed axes and current readouts. */
export function JointGraphs({ samples, events }: { samples: Sample[]; events: PlotEvent[] }) {
  const baseId = useId()
  const latest = samples[samples.length - 1]
  const end = Math.max(HISTORY_SECONDS, latest.time)
  const start = end - HISTORY_SECONDS
  const visibleEvents = events.filter(event => event.time >= start)
  const x = (time: number) => 48 + (time - start) / HISTORY_SECONDS * 330

  return (
    <section className="joint-lab__plots" aria-label="Live graphs">
      <div className="joint-lab__plot-grid">
        {charts.map(({ title, units, minimum, traces }, index) => {
          let limit = minimum
          for (const sample of samples) {
            for (const trace of traces) limit = Math.max(limit, Math.abs(sample[trace.key] ?? 0))
          }
          const y = (value: number) => 68 - value / limit * 52
          const titleId = `${baseId}-chart-${index}`
          const clipId = `${titleId}-clip`
          return (
            <section className="panel joint-lab__plot" key={title} aria-labelledby={titleId}>
              <h2 id={titleId} className="h5">{title} <span className="muted">({units})</span></h2>
              <svg viewBox="0 0 392 150" aria-hidden="true">
                <defs><clipPath id={clipId}><rect x="48" y="12" width="330" height="112" /></clipPath></defs>
                {[limit, 0, -limit].map(value => (
                  <g key={value}>
                    <text x="42" y={y(value)} textAnchor="end" dominantBaseline="middle">{axisNumber.format(value)}</text>
                    <line className="joint-lab__gridline" x1="48" x2="378" y1={y(value)} y2={y(value)} />
                  </g>
                ))}
                {[start, start + HISTORY_SECONDS / 2, end].map(time => (
                  <text key={time} x={x(time)} y="142" textAnchor="middle">{axisNumber.format(time)} s</text>
                ))}
                <g clipPath={`url(#${clipId})`}>
                  {visibleEvents.map(({ time, label }, eventIndex) => (
                    <line key={`${time}-${eventIndex}`} className="joint-lab__event-line"
                      x1={x(time)} x2={x(time)} y1="12" y2="124"><title>{label} at {time.toFixed(2)} s</title></line>
                  ))}
                  {traces.map(({ key, dash }) => (
                    <path key={key} className={`joint-lab__trace joint-lab__trace--${key}`}
                      d={tracePath(samples, key, x, y)} strokeDasharray={dash} />
                  ))}
                </g>
              </svg>
              <ul className="joint-lab__plot-legend" aria-label="Current values">
                {traces.map(({ key, label, dash }) => (
                  <li key={key}>
                    <svg viewBox="0 0 20 6" width="20" height="6" aria-hidden="true">
                      <path className={`joint-lab__trace joint-lab__trace--${key}`} d="M0 3H20" strokeDasharray={dash} />
                    </svg>
                    <span>{label} <strong>{latest[key] === null ? '—' : `${latest[key].toFixed(2)} ${units}`}</strong></span>
                  </li>
                ))}
              </ul>
              {traces.some(trace => trace.key === 'motor') && <PidExplanation />}
            </section>
          )
        })}
      </div>
      <section className="panel joint-lab__events" aria-label="Graph events">
        <h2 className="h6">Graph events</h2>
        <ul>
          {visibleEvents.slice().reverse().map(({ time, label }, index) => (
            <li key={`${time}-${index}`}><strong>{time.toFixed(2)} s</strong> {label}</li>
          ))}
        </ul>
      </section>
    </section>
  )
}
