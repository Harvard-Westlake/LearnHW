import { Tex } from '../../../components/tex'
import FieldGraph from './FieldGraph'
import Teaching from './Teaching'
import './styles.css'

function Controls() {
  return (
    <section className="panel controls" aria-labelledby="ef-controls-heading">
      <div className="panel-head">
        <h2 id="ef-controls-heading" data-step="1">Set up</h2>
      </div>
      <fieldset disabled>
        <legend className="sr-only">Example distribution controls</legend>
        <div className="field">
          <label htmlFor="ef-model">Charge distribution</label>
          <select id="ef-model">
            <option>Solid sphere</option>
            <option>Thin spherical shell</option>
            <option>Infinite solid cylinder</option>
            <option>Infinite slab</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="ef-charge">Total sphere charge, Q</label>
          <div className="value-unit">
            <input id="ef-charge" type="number" defaultValue="1" step="0.1" />
            <span>nC</span>
          </div>
          <input type="range" min="-10" max="10" step="0.1" defaultValue="1" aria-label="Total sphere charge slider" />
          <small>Uniformly distributed throughout the sphere.</small>
        </div>
        <div className="field">
          <label htmlFor="ef-radius">Object radius, R</label>
          <div className="value-unit">
            <input id="ef-radius" type="number" min="0.1" max="5" step="0.1" defaultValue="1" />
            <span>m</span>
          </div>
          <input type="range" min="0.1" max="5" step="0.1" defaultValue="1" aria-label="Object radius slider" />
          <small>Resizing keeps total charge Q fixed.</small>
        </div>
        <div className="field">
          <label htmlFor="ef-distance">Observation distance, r</label>
          <div className="value-unit">
            <input id="ef-distance" type="number" min="0" max="15" step="0.1" defaultValue="1.5" />
            <span>m</span>
          </div>
          <input type="range" min="0" max="15" step="0.1" defaultValue="1.5" aria-label="Observation distance slider" />
          <small>Measured from the center.</small>
        </div>
      </fieldset>
      <details>
        <summary>View settings</summary>
        <fieldset disabled>
          <legend className="sr-only">Example view settings</legend>
          <label className="check">
            <input type="checkbox" defaultChecked />Electric field arrows</label>
          <label className="check">
            <input type="checkbox" defaultChecked />Gaussian surface</label>
          <label className="check">
            <input type="checkbox" defaultChecked />Charge signs (+ / −)</label>
          <label className="check">
            <input type="checkbox" />Cutaway</label>
        </fieldset>
      </details>
      <div className="actions">
        <button className="primary" disabled>Reset all</button>
        <button disabled>Reset view</button>
      </div>
    </section>
  )
}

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

// Readouts mirror the approved fixed example until live calculations are added.
function Results() {
  return (
    <aside className="results" aria-label="Observation results">
      <section className="panel results-panel">
        <div className="panel-head">
          <h2 data-step="4">At r = 1.5 m</h2>
        </div>
        <p className="tag">Outside the charged object</p>
        <div className="metric">
          <p className="metric-label">Field magnitude</p>
          <div className="metric-value">3.994 <small>N/C</small>
          </div>
          <p className="direction">Direction: radially outward</p>
        </div>
        <div className="metric">
          <p className="metric-label">Enclosed charge</p>
          <div className="metric-value">+1.000 <small>nC</small>
          </div>
        </div>
        <div className="metric">
          <p className="metric-label">Electric flux</p>
          <div className="metric-value">+112.9 <small>N·m²/C</small>
          </div>
        </div>
      </section>
    </aside>
  )
}

export default function ElectricFieldExplorer() {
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
          <Controls />
          <div className="center-stack">
            <section className="panel scene-panel" aria-labelledby="ef-scene-heading">
              <div className="panel-head">
                <h2 id="ef-scene-heading">Charge &amp; Gaussian surface</h2>
                <span className="tag">Solid sphere · positive charge</span>
              </div>
              <div className="ef-scene-blank" aria-hidden="true" />
            </section>
            <FieldGraph />
          </div>
          <Results />
        </div>
        <Teaching />
        <footer className="ef-preview-note">Layout preview · controls disabled · Example: Q = +1 nC, R = 1 m, r = 1.5 m.</footer>
      </div>
    </main>
  )
}
