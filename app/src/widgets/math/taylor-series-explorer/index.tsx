import { CoordinatePlane, PlotFrame } from '../../../components/explorer'
import { createPlane } from '../../../utils/plane'

const plane = createPlane({
  width: 760,
  height: 520,
  margin: { top: 18, right: 18, bottom: 36, left: 42 },
  xMin: -3,
  xMax: 3,
  yMin: -2,
  yMax: 6,
})

export default function TaylorSeriesExplorer() {
  return (
    <main className="page xp-page">
      <div className="container container--wide">
        <section className="panel xp-hero">
          <div className="eyebrow">Math Explorer</div>
          <div className="xp-hero__row">
            <div className="xp-hero__copy">
              <h1 className="h2 xp-hero__title">Taylor Series Explorer</h1>
              <p className="lead xp-hero__lead">
                See how adding terms changes the fit of a Taylor polynomial near its center.
              </p>
            </div>
          </div>
        </section>

        <div className="xp-layout">
          <aside className="xp-sidebar" aria-labelledby="taylor-controls-heading">
            <section className="panel xp-controls-panel">
              <h2 className="h6 eyebrow" id="taylor-controls-heading">Controls</h2>
              <p className="helper-text">Interactive examples coming soon.</p>
            </section>
          </aside>

          <div className="xp-center">
            <PlotFrame label="Coordinate Plane">
              <CoordinatePlane
                plane={plane}
                id="taylor-graph"
                title="Taylor series coordinate plane"
                desc="An empty coordinate grid for plotting a function and its Taylor polynomials."
              />
            </PlotFrame>
          </div>

          <aside className="xp-insights" aria-labelledby="taylor-results-heading">
            <section className="panel xp-insights-panel">
              <h2 className="h6 eyebrow" id="taylor-results-heading">Results</h2>
              <p className="helper-text">The current polynomial and approximation error will appear here.</p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  )
}
