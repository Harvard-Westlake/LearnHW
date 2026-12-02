import { useState } from 'react'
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

const { center, coefficients, evaluate, factorials } = EXPONENTIAL_EXAMPLE
const maxOrder = coefficients.length - 1
const functionPath = curvePath(samplePoints(plane, evaluate), plane)
const centerX = plane.mapX(center)

const termDescriptions = [
  'The constant term matches the function value at the center.',
  'The linear term matches the slope at the center.',
  'The quadratic term matches the second derivative at the center.',
]

function exponentialTermTex(power: number, factorial: number) {
  if (power === 0) return '1'
  if (power === 1) return 'x'
  return `\\frac{x^{${power}}}{${factorial}}`
}

export default function TaylorSeriesExplorer() {
  const [order, setOrder] = useState(0)
  const polynomialPath = curvePath(
    samplePoints(plane, x => evaluateTaylorPolynomial(x, center, coefficients, order)),
    plane,
  )
  const factorial = factorials[order]
  const derivativeTex = order === 0 ? `f(${center})` : `f^{(${order})}(${center})`
  const coefficientTex = factorial === 1 ? '1' : `\\frac{1}{${factorial}}`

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
              <output className="xp-info-row__label" aria-live="polite" aria-atomic="true">
                Order {order} of {maxOrder}
              </output>
              <div className="xp-controls-panel__actions">
                <button
                  className="btn btn--outline"
                  type="button"
                  onClick={() => setOrder(current => Math.max(0, current - 1))}
                  disabled={order === 0}
                >
                  Previous
                </button>
                <button
                  className="btn"
                  type="button"
                  onClick={() => setOrder(current => Math.min(maxOrder, current + 1))}
                  disabled={order === maxOrder}
                >
                  Next term
                </button>
              </div>
            </section>
          </aside>

          <div className="xp-center">
            <PlotFrame label="Coordinate Plane">
              <CoordinatePlane
                plane={plane}
                id="taylor-graph"
                title="Exponential function and its Taylor polynomial"
                desc={`The dashed exponential curve and the solid Taylor polynomial through order ${order} meet at the expansion center, x equals ${center}.`}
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
                    { kind: 'transformed', label: <Tex tex={`P_{${order}}(x)`} /> },
                    { kind: 'guide', label: <>Center <Tex tex={`x = ${center}`} /></> },
                  ]}
                />
              </div>
            </PlotFrame>
          </div>

          <aside className="xp-insights" aria-labelledby="taylor-results-heading">
            <section className="panel xp-insights-panel">
              <h2 className="h6 eyebrow" id="taylor-results-heading">Results</h2>
              <section className="xp-info-section">
                <h3 className="xp-info-section__title">Taylor polynomial</h3>
                <div className="xp-equation-strip xp-equation-strip--wrap">
                  <Tex tex={`P_{${order}}(x) =`} />
                  {factorials.slice(0, order + 1).map((denominator, power) => (
                    <span key={power} className="xp-equation-strip__cell">
                      {power > 0 && <Tex tex="{}+{}" />}
                      <Tex
                        tex={exponentialTermTex(power, denominator)}
                        className={power === order ? 'xp-term xp-term--a' : undefined}
                      />
                    </span>
                  ))}
                </div>
              </section>
              <section className="xp-info-section">
                <h3 className="xp-info-section__title">Coefficient of the highlighted term</h3>
                <Tex tex={`\\frac{${derivativeTex}}{${order}!} = \\frac{1}{${order}!} = ${coefficientTex}`} />
                <p className="xp-insights__note">
                  {termDescriptions[order] ?? `This term matches the derivative of order ${order} at the center.`}
                </p>
              </section>
            </section>
          </aside>
        </div>
      </div>
    </main>
  )
}
