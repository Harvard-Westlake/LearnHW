import { useReducer, useState } from 'react'
import Controls from './Controls'
import DistributionScene from './DistributionScene'
import { DEFAULT_SCENE_SETTINGS, type SceneSettings } from './sphereGeometry'
import { createExploration, explorationReducer, MODEL_LABELS } from './exploration'
import { Tex } from '../../../components/tex'
import FieldGraph from './FieldGraph'
import Teaching from './Teaching'
import Results from './Results'
import type { GraphAxes } from './graph'
import type { ExplorationAction } from './exploration'
import './styles.css'

function GaussLaw() {
  return (
    <section className="panel law-panel" aria-labelledby="ef-law-heading">
      <h2 id="ef-law-heading">Gauss’s law</h2>
      <div className="equation">
        <Tex tex={"\\Phi_E=\\oiint_S\\mathbf E\\cdot d\\mathbf A=\\frac{Q_{\\mathrm{enc}}}{\\varepsilon_0}"} display />
      </div>
      <p className="small">The net electric flux through a closed surface equals the enclosed charge divided by the permittivity of free space, ε₀.</p>
    </section>
  )
}

export default function ElectricFieldExplorer() {
  const [state, reduce] = useReducer(explorationReducer, undefined, createExploration)
  const [lockedAxes, setLockedAxes] = useState<GraphAxes | null>(null)
  const [sceneSettings, setSceneSettings] = useState<SceneSettings>(DEFAULT_SCENE_SETTINGS)
  const [resetView, setResetView] = useState(0)
  const dispatch = (action: ExplorationAction) => {
    if (action.type === 'reset') {
      setLockedAxes(null)
      setSceneSettings(DEFAULT_SCENE_SETTINGS)
      setResetView(value => value + 1)
    }
    reduce(action)
  }
  const { model, distance, errors } = state.models[state.selected]
  const polarity = model.charge.value === 0 ? 'zero charge' : model.charge.value > 0 ? 'positive charge' : 'negative charge'
  return (
    <main className="page ef-page">
      <div className="ef-container">
        <header className="compact-header">
          <div>
            <p className="eyebrow red">Physics · Electricity &amp; Magnetism</p>
            <h1><img className="page-title-mark" src="/favicon.ico" width="40" height="40" alt="" />
              <span>Electric Field &amp; Gauss’s Law</span>
            </h1>
            <p className="intro">Explore how symmetry connects a charge distribution to its electric field, enclosed charge, and flux.</p>
          </div></header>
        <div className="workspace">
          <GaussLaw />
          <Controls state={state} dispatch={dispatch} sceneSettings={sceneSettings}
            onSceneSettings={setSceneSettings} onResetView={() => setResetView(value => value + 1)} />
          <div className="center-stack">
            <section className="panel scene-panel" aria-labelledby="ef-scene-heading">
              <div className="panel-head">
                <h2 id="ef-scene-heading">Charge &amp; Gaussian surface</h2>
                <span className="tag">{MODEL_LABELS[state.selected]} · {polarity}</span>
              </div>
              <DistributionScene model={model} distance={distance} settings={sceneSettings} resetView={resetView} />
            </section>
            <FieldGraph model={model} distance={distance} error={errors.distance}
              lockedAxes={lockedAxes} onLock={setLockedAxes}
              onSelect={value => dispatch({ type: 'slide', parameter: 'distance', value })} />
          </div>
          <Results model={model} distance={distance} />
        </div>
        <Teaching model={model} distance={distance} />
      </div>
    </main>
  )
}
