import { useMemo, useRef, useState } from 'react'
import { CoordinatePlane, Legend, PlotFrame } from '../../../components/explorer'
import { Tex } from '../../../components/tex'
import { clamp, roundTo } from '../../../utils/format'
import { createPlane, curvePath, inPlane, samplePoints } from '../../../utils/plane'
import { TaylorCrashCourse, type TaylorExercise } from './crash-course'
import { evaluateTaylorPolynomial, EXPONENTIAL_EXAMPLE, geometricSeriesBehavior, TAYLOR_EXAMPLES, taylorAbsoluteError, taylorFunctionPath, taylorTermTex } from './math'

const termDescriptions = [
  'The constant term matches the function value at the center.',
  'The linear term matches the slope at the center.',
  'The quadratic term matches the second derivative at the center.',
]

const geometricNotes = {
  center: 'The constant term is already exact at the center because every higher power is zero.',
  converges: 'At this x, each new term shrinks the absolute error. Try x = 1.2 to see the opposite behavior.',
  diverges: 'The function has a value here. The series diverges because the powers of x grow in magnitude, increasing the absolute error at each step.',
  'left-endpoint': 'At x = −1, the partial sums alternate between 1 and 0. The function value and the absolute error are both ½.',
  'right-endpoint': 'At x = 1, every term is 1, so the partial sums grow without bound.',
}

const probeNumberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 5 })
const scientificErrorThreshold = 0.0001

function formatProbeValue(value: number, scientificThreshold = 1e-5) {
  if (!Number.isFinite(value)) return 'Out of range'
  const magnitude = Math.abs(value)
  if (magnitude >= 1e6 || (magnitude > 0 && magnitude < scientificThreshold)) return value.toExponential(4)
  return probeNumberFormat.format(value)
}

export default function TaylorSeriesExplorer() {
  const [{ example, order, probeInput }, setState] = useState({
    example: EXPONENTIAL_EXAMPLE,
    order: 0,
    probeInput: String(EXPONENTIAL_EXAMPLE.initialProbe),
  })
  const [orderDraft, setOrderDraft] = useState<string | null>(null)
  const exampleSelect = useRef<HTMLSelectElement>(null)
  const { center, coefficients, domain, terms } = example
  const maxOrder = coefficients.length - 1
  const { plane, functionPath } = useMemo(() => {
    const plane = createPlane({
      width: 760,
      height: 520,
      margin: { top: 18, right: 18, bottom: 36, left: 42 },
      ...example.view,
    })
    return { plane, functionPath: taylorFunctionPath(example, plane) }
  }, [example])
  const centerX = plane.mapX(center)
  const polynomialPath = useMemo(
    () => curvePath(samplePoints(plane, x => evaluateTaylorPolynomial(x, center, coefficients, order)), plane),
    [plane, center, coefficients, order],
  )
  const derivativeTex = order === 0 ? `f(${center})` : `f^{(${order})}(${center})`
  const coefficientTex = `${terms[order].numerator < 0 ? '-' : ''}${taylorTermTex(example, order, false)}`
  const termDescription = terms[order].numerator === 0
    ? (order === 0
      ? 'The function value at the center is zero, so the starting polynomial is zero.'
      : `The derivative of order ${order} at the center is zero. Adding zero leaves the polynomial and graph unchanged.`)
    : (termDescriptions[order] ?? `This term matches the derivative of order ${order} at the center.`)
  // Skip earlier zero terms while keeping the current step visible even when its coefficient is zero.
  const visiblePowers = terms.slice(0, order + 1).flatMap(({ numerator }, power) => (
    numerator !== 0 || power === order ? [power] : []
  ))
  const probeX = probeInput === '' ? NaN : Number(probeInput)
  const hasProbe = Number.isFinite(probeX)
  const functionDefined = domain?.contains(probeX) ?? true
  const geometricNote = hasProbe && example.id === 'geometric' ? geometricNotes[geometricSeriesBehavior(probeX)] : null
  const functionValue = functionDefined ? example.evaluate(probeX) : NaN
  const polynomialValue = evaluateTaylorPolynomial(probeX, center, coefficients, order)
  const absoluteError = taylorAbsoluteError(example, probeX, order, functionValue, polynomialValue)
  const errorValue = absoluteError === null
    ? 'Below numerical precision'
    : formatProbeValue(absoluteError, scientificErrorThreshold)
  const probeReadings = [
    { label: 'Function', value: functionDefined ? formatProbeValue(functionValue) : 'Undefined' },
    { label: 'Polynomial', value: formatProbeValue(polynomialValue) },
    { label: 'Absolute error', value: functionDefined ? errorValue : 'Undefined' },
  ]
  const showProbe = probeX >= plane.xMin && probeX <= plane.xMax
  const probePlotX = plane.mapX(probeX)

  function selectExample(id: string, initialOrder = 0, probeX?: number) {
    const selected = TAYLOR_EXAMPLES.find(preset => preset.id === id)
    if (!selected) return
    setOrderDraft(null)
    setState({
      example: selected,
      order: clamp(initialOrder, 0, selected.coefficients.length - 1),
      probeInput: String(probeX ?? selected.initialProbe),
    })
  }

  function tryLesson({ exampleId, order, probeX }: TaylorExercise) {
    selectExample(exampleId, order, probeX)
    requestAnimationFrame(() => exampleSelect.current?.focus())
  }

  function setOrder(value: number) {
    if (!Number.isFinite(value)) return
    setState(current => ({
      ...current,
      order: clamp(Math.round(value), 0, current.example.coefficients.length - 1),
    }))
  }

  function commitOrder(value: number) {
    setOrder(value)
    setOrderDraft(null)
  }

  function setProbeInput(value: string) {
    setState(current => ({ ...current, probeInput: value }))
  }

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
              <div>
                <label className="label" htmlFor="taylor-example">Example</label>
                <select
                  className="select"
                  id="taylor-example"
                  ref={exampleSelect}
                  value={example.id}
                  onChange={event => selectExample(event.target.value)}
                >
                  {TAYLOR_EXAMPLES.map(preset => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
                </select>
              </div>
              <div>
                <div className="xp-param__head">
                  <output className="xp-info-row__label" aria-live="polite" aria-atomic="true">
                    Order {order} of {maxOrder}
                  </output>
                  <input
                    className="input taylor-order-input"
                    type="number"
                    aria-label="Order number"
                    inputMode="numeric"
                    min={0}
                    max={maxOrder}
                    step={1}
                    value={orderDraft ?? order}
                    onChange={event => {
                      const { value, valueAsNumber } = event.currentTarget
                      setOrderDraft(value)
                      if (Number.isInteger(valueAsNumber) && valueAsNumber >= 0 && valueAsNumber <= maxOrder) {
                        setOrder(valueAsNumber)
                      }
                    }}
                    onBlur={event => commitOrder(event.currentTarget.valueAsNumber)}
                    onKeyDown={event => {
                      if (event.key === 'Enter') event.currentTarget.blur()
                    }}
                  />
                </div>
                <input
                  className="range"
                  type="range"
                  aria-label="Taylor order slider"
                  min={0}
                  max={maxOrder}
                  step={1}
                  value={order}
                  onChange={event => commitOrder(event.currentTarget.valueAsNumber)}
                />
              </div>
              <div className="xp-controls-panel__actions">
                <button
                  className="btn btn--outline"
                  type="button"
                  onClick={() => commitOrder(order - 1)}
                  disabled={order === 0}
                >
                  Previous
                </button>
                <button
                  className="btn"
                  type="button"
                  onClick={() => commitOrder(order + 1)}
                  disabled={order === maxOrder}
                >
                  Next term
                </button>
              </div>
              <div>
                <label className="label" htmlFor="taylor-probe-x">Probe x</label>
                <input
                  className="input"
                  id="taylor-probe-x"
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={probeInput}
                  onChange={event => setProbeInput(event.target.value)}
                  aria-describedby="taylor-probe-hint"
                />
                <span className="helper-text" id="taylor-probe-hint">Drag across the graph or type an x value.</span>
              </div>
            </section>
          </aside>

          <div className="xp-center">
            <PlotFrame label="Coordinate Plane">
              <CoordinatePlane
                key={example.id}
                plane={plane}
                id="taylor-graph"
                title={`${example.label} and its Taylor polynomial`}
                desc={`The dashed function curve and the solid Taylor polynomial through order ${order} meet at the expansion center, x equals ${center}.`}
                onPlotSelect={({ x }) => setProbeInput(String(roundTo(x, 2)))}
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
                {showProbe && (
                  <g aria-hidden="true">
                    {functionDefined && (
                      <line
                        x1={probePlotX}
                        x2={probePlotX}
                        y1={plane.mapY(clamp(functionValue, plane.yMin, plane.yMax))}
                        y2={plane.mapY(clamp(polynomialValue, plane.yMin, plane.yMax))}
                        className="xp-graph__probe-gap"
                      />
                    )}
                    {inPlane(plane, { x: probeX, y: functionValue }) && (
                      <circle cx={probePlotX} cy={plane.mapY(functionValue)} r={6} className="xp-graph__point xp-graph__point--parent" />
                    )}
                    {inPlane(plane, { x: probeX, y: polynomialValue }) && (
                      <circle cx={probePlotX} cy={plane.mapY(polynomialValue)} r={6} className="xp-graph__point xp-graph__point--transformed" />
                    )}
                  </g>
                )}
              </CoordinatePlane>

              <div className="xp-plot-foot">
                <Legend
                  items={[
                    { kind: 'parent', label: <Tex tex={`f(x) = ${example.functionTex}`} /> },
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
                  {visiblePowers.map((power, index) => {
                    const sign = terms[power].numerator < 0 ? '-' : '+'
                    const prefix = index === 0 ? (sign === '-' ? '-' : '') : `{}${sign}`
                    return (
                      <span key={power} className="xp-equation-strip__cell">
                        <Tex
                          tex={`${prefix}${taylorTermTex(example, power)}`}
                          className={power === order ? 'xp-term xp-term--a' : undefined}
                        />
                      </span>
                    )
                  })}
                </div>
              </section>
              <section className="xp-info-section">
                <h3 className="xp-info-section__title">Coefficient of the highlighted term</h3>
                <Tex tex={`\\frac{${derivativeTex}}{${order}!} = ${coefficientTex}`} />
                <p className="xp-insights__note">{termDescription}</p>
              </section>
              <section className="xp-info-section">
                <h3 className="xp-info-section__title">Probe readings</h3>
                <div aria-live="polite" aria-atomic="true">
                  {probeReadings.map(({ label, value }) => (
                    <div className="xp-info-row" key={label}>
                      <span className="xp-info-row__label">{label}</span>
                      <span className="xp-info-row__value">{hasProbe ? value : '—'}</span>
                    </div>
                  ))}
                  {hasProbe && domain && !functionDefined && (
                    <p className="xp-insights__note">
                      {domain.explanation} The polynomial still has a value here, and absolute error needs both values.
                    </p>
                  )}
                  {geometricNote && (
                    <p className="xp-insights__note">
                      The geometric series converges for <Tex tex="-1 < x < 1" />. {geometricNote}
                    </p>
                  )}
                </div>
              </section>
            </section>
          </aside>
        </div>

        <TaylorCrashCourse onTry={tryLesson} />
      </div>
    </main>
  )
}
