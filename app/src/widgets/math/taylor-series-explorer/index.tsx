import { CoordinatePlane, Legend, PlotFrame } from '../../../components/explorer'
import { Tex } from '../../../components/tex'
import { createPlane, curvePath, samplePoints } from '../../../utils/plane'
import { evaluateTaylorPolynomial, EXPONENTIAL_EXAMPLE } from './math'

const plane = createPlane({
  width: 760,
  height: 520,
  margin: { top: 18, right: 18, bottom: 36, left: 42 },
  xMin: -3,
  xMax: 3,
  yMin: -2,
  yMax: 6,
})

const { center, coefficients, evaluate } = EXPONENTIAL_EXAMPLE
const order = 0
const functionPath = curvePath(samplePoints(plane, evaluate), plane)
const polynomialPath = curvePath(
  samplePoints(plane, x => evaluateTaylorPolynomial(x, center, coefficients, order)),
  plane,
)
const centerX = plane.mapX(center)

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
                title="Exponential function and its Taylor polynomial"
                desc="The dashed exponential curve and the horizontal line y equals 1 meet at the expansion center, x equals 0."
              >
                <line
                  x1={centerX}
                  y1={plane.margin.top}
                  x2={centerX}
                  y2={plane.margin.top + plane.plotHeight}
                  className="xp-graph__guide"
                />
                <path d={functionPath} className="xp-graph__curve xp-graph__curve--parent" />
                <path d={polynomialPath} className="xp-graph__curve xp-graph__curve--transformed" />
              </CoordinatePlane>

              <div className="xp-plot-foot">
                <Legend
                  items={[
                    { kind: 'parent', label: <Tex tex="f(x) = e^x" /> },
                    { kind: 'transformed', label: <Tex tex={`P_{${order}}(x) = ${coefficients[order]}`} /> },
                    { kind: 'guide', label: <>Center <Tex tex={`x = ${center}`} /></> },
                  ]}
                />
              </div>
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
