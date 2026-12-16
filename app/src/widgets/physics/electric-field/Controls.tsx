import { keyboardDistance } from './graph'
import type { SceneSettings } from './sphereGeometry'
import type { Dispatch } from 'react'
import {
  MODEL_LABELS, sizeOf, chargeSliderExtent, type Exploration, type ExplorationAction, type Parameter,
} from './exploration'
import type { Distribution, DistributionKind } from './physics'

function chargeDescription(model: Distribution): { label: string; hint: string } {
  switch (model.kind) {
    case 'solid-sphere': return {
      label: 'Total sphere charge, Q', hint: 'Uniformly distributed throughout the sphere.',
    }
    case 'spherical-shell': return {
      label: 'Total shell charge, Q', hint: 'Uniformly distributed over the shell surface.',
    }
    case 'solid-cylinder': return {
      label: 'Charge in 1 m of cylinder, Q', hint: 'Uniformly distributed in the cylinder; Q refers to a fixed 1 m length.',
    }
    case 'slab': return {
      label: 'Charge in 1 m² of slab, Q', hint: 'Uniformly distributed through the slab; Q refers to a 1 m² column through its full thickness.',
    }
  }
}

type Props = {
  state: Exploration; dispatch: Dispatch<ExplorationAction>
  sceneSettings: SceneSettings; onSceneSettings: (settings: SceneSettings) => void; onResetView: () => void
}

export default function Controls({ state, dispatch, sceneSettings, onSceneSettings, onResetView }: Props) {
  const { model, distance, drafts, errors } = state.models[state.selected]
  const charge = chargeDescription(model)
  const extent = chargeSliderExtent(model.charge.value / 1e-9)
  const fields: { parameter: Parameter; label: string; unit: string; value: number; min: number; max: number; hint: string }[] = [
    { parameter: 'charge', ...charge, unit: 'nC', value: model.charge.value / 1e-9, min: -extent, max: extent },
    { parameter: 'size', label: model.kind === 'slab' ? 'Slab half-thickness, a' : 'Object radius, R', unit: 'm', value: sizeOf(model), min: 0.1, max: 5,
      hint: 'Resizing keeps charge Q fixed.' },
    { parameter: 'distance', label: 'Observation distance, r', unit: 'm', value: distance, min: 0, max: 15,
      hint: `Measured from the ${model.kind === 'slab' ? 'midplane' : model.kind === 'solid-cylinder' ? 'cylinder axis' : 'center'}.` },
  ]
  return (
    <section className="panel controls" aria-labelledby="ef-controls-heading">
      <div className="panel-head"><h2 id="ef-controls-heading" data-step="1">Set up</h2></div>
      <p className="small" id="ef-validation-help">Invalid edits keep the last valid setup in the scene, graph, and results.</p>
      <fieldset>
        <legend className="sr-only">Distribution controls</legend>
        <div className="field">
          <label htmlFor="ef-model">Charge distribution</label>
          <select id="ef-model" value={state.selected} onChange={event => dispatch({ type: 'select', kind: event.target.value as DistributionKind })}>
            {Object.entries(MODEL_LABELS).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
          </select>
        </div>
        {fields.map(({ parameter, label, unit, value, min, max, hint }) => (
          <div className="field" key={parameter}>
            <label htmlFor={`ef-${parameter}`}>{label}</label>
            <div className="value-unit">
              <input id={`ef-${parameter}`} type="text" inputMode="decimal" value={drafts[parameter]}
                aria-invalid={!!errors[parameter]} aria-describedby={`ef-${parameter}-unit ef-${parameter}-hint ef-validation-help ef-${parameter}-error`}
                onChange={event => dispatch({ type: 'edit', parameter, text: event.target.value })} />
              <span id={`ef-${parameter}-unit`}>{unit}</span>
            </div>
            <input type="range" min={min} max={max} step="0.01" value={value} aria-label={`${label} slider`} aria-valuetext={`${value} ${unit}`}
              aria-describedby={`ef-${parameter}-hint ef-${parameter}-error`}
              onKeyDown={event => {
                if (parameter !== 'distance') return
                const next = keyboardDistance(model, distance, event.key)
                if (next === null) return
                event.preventDefault()
                dispatch({ type: 'slide', parameter, value: next })
              }}
              onChange={event => dispatch({ type: 'slide', parameter, value: Number(event.target.value) })} />
            <small id={`ef-${parameter}-hint`}>{hint}</small>
            <small id={`ef-${parameter}-error`} className="validation" role="status" aria-atomic="true">{errors[parameter]}</small>
          </div>
        ))}
        {model.kind === 'solid-cylinder' && <p className="small">Gaussian cylinder length: 1 m.</p>}
        {model.kind === 'slab' && <p className="small">Gaussian pillbox face area: 1 m² per face.</p>}
      </fieldset>
      <details>
        <summary>View settings</summary>
        <fieldset>
          <legend className="sr-only">Scene settings</legend>
          {([['arrows', 'Electric field arrows'], ['gaussian', 'Gaussian surface'], ['signs', 'Charge signs (+ / −)'], ['cutaway', 'Cutaway']] as const).map(([key, label]) =>
            <label className="check" key={key}><input type="checkbox" checked={sceneSettings[key]}
              onChange={event => onSceneSettings({ ...sceneSettings, [key]: event.target.checked })} />{label}</label>)}
        </fieldset>
      </details>
      <div className="actions">
        <button className="primary" onClick={() => dispatch({ type: 'reset' })}>Reset all</button>
        <button onClick={onResetView}>Reset view</button>
      </div>
    </section>
  )
}
