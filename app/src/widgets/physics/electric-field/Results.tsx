import { MODEL_LABELS } from './exploration'
import { formatNumber } from './graph'
import { calculate, type Distribution, type FieldDirection } from './physics'

const DIRECTIONS: Record<FieldDirection, string> = {
  'radially-outward': 'radially outward', 'radially-inward': 'radially inward',
  'away-from-midplane': 'away from the midplane', 'toward-midplane': 'toward the midplane',
  none: 'none (zero field)',
}

export default function Results({ model, distance }: { model: Distribution; distance: number }) {
  const result = calculate(model, distance)
  const region = result.region === 'center'
    ? model.kind === 'slab' ? 'At the midplane' : model.kind === 'solid-cylinder' ? 'On the cylinder axis' : 'At the center'
    : result.region === 'boundary' ? 'At the material boundary'
      : result.region === 'inside' ? 'Inside the charged object' : 'Outside the charged object'
  return (
    <aside className="results" aria-label="Observation results">
      <p className="sr-only" role="status" aria-atomic="true">
        {MODEL_LABELS[model.kind]}. Observation {formatNumber(distance)} m. {region}.
        Field magnitude {formatNumber(result.fieldMagnitude)} N/C, {DIRECTIONS[result.direction]}.
        Enclosed charge {formatNumber(result.enclosedCharge / 1e-9, true)} nC.
        Electric flux {formatNumber(result.flux, true)} N·m²/C.
      </p>
      <section className="panel results-panel">
        <div className="panel-head"><h2 data-step="4">Observation at r = {formatNumber(distance)} m</h2></div>
        <p className="small">{MODEL_LABELS[model.kind]}</p>
        <p className="tag">{region}</p>
        <div className="metric">
          <p className="metric-label">Field magnitude</p>
          <div className="metric-value">{formatNumber(result.fieldMagnitude)} <small>N/C</small></div>
          <p className="direction">Direction: {DIRECTIONS[result.direction]}</p>
        </div>
        <div className="metric">
          <p className="metric-label">Enclosed charge</p>
          <div className="metric-value">{formatNumber(result.enclosedCharge / 1e-9, true)} <small>nC</small></div>
        </div>
        <div className="metric">
          <p className="metric-label">Electric flux</p>
          <div className="metric-value">{formatNumber(result.flux, true)} <small>N·m²/C</small></div>
        </div>
        {model.kind === 'solid-cylinder' && <p className="small">Enclosed charge and flux use a 1 m Gaussian cylinder length.</p>}
        {model.kind === 'slab' && <p className="small">Enclosed charge and flux use a pillbox with two 1 m² faces.</p>}
      </section>
    </aside>
  )
}
