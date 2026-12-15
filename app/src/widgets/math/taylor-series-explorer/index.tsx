import { useCallback, useMemo, useState, type FormEvent } from 'react'
import { CoordinatePlane, Legend, PlotFrame } from '../../../components/explorer'
import { Tex } from '../../../components/tex'
import { clamp, roundTo } from '../../../utils/format'
import { curvePath, inPlane, panView, sameView, samplePoints, zoomView, type Point, type View, type ZoomAxis } from '../../../utils/plane'
import {
  createCustomTaylorExample, createTaylorPlane, evaluateTaylorPolynomial, EXPONENTIAL_EXAMPLE,
  fullPolynomialOrder, geometricSeriesBehavior, TAYLOR_EXAMPLES, taylorAbsoluteError, taylorFunctionPath,
  taylorNumberTex, taylorTermIsRounded, taylorTermTex, type CustomTaylorExample, type TaylorExample,
} from './math'

const zoomStep = 1.25

const termDescriptions = [
  'The constant term matches the function value at the center.',
  'The linear term matches the slope at the center.',
  'The quadratic term matches the second derivative at the center.',
]

const geometricNotes = {
  center: 'The constant term is already exact at the center because every higher power is zero.',
  converges: 'At this x, each new term shrinks the absolute error.',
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

function probeEvaluation(expression: string, value: number) {
  const reading = formatProbeValue(value)
  if (!Number.isFinite(value)) return reading

  const relation = Number(reading.replaceAll(',', '')) === value ? '=' : '\\approx'
  return (
    <span className="taylor-probe-calculation">
      <Tex tex={`${expression} ${relation}`} />
      <span>{reading}</span>
    </span>
  )
}

function CustomFunctionEditor({ applied, onApply }: {
  applied: CustomTaylorExample | null
  onApply: (example: CustomTaylorExample) => void
}) {
  const [expression, setExpression] = useState('')
  const [centerInput, setCenterInput] = useState('0')
  const [{ expressionError, centerError }, setErrors] = useState<{ expressionError?: string; centerError?: string }>({})
  const trimmedExpression = expression.trim()
  const center = centerInput === '' ? NaN : Number(centerInput)
  const isApplied = applied?.source === trimmedExpression && applied.center === center

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!trimmedExpression || !Number.isFinite(center)) {
      setErrors({
        expressionError: trimmedExpression ? undefined : 'Enter a function of x.',
        centerError: Number.isFinite(center) ? undefined : 'Enter a finite number for the center.',
      })
      return
    }

    try {
      const example = createCustomTaylorExample(trimmedExpression, center)
      setErrors({})
      onApply(example)
    } catch (error) {
      if (error instanceof SyntaxError) setErrors({ expressionError: error.message })
      else if (error instanceof RangeError) setErrors({ centerError: error.message })
      else throw error
    }
  }

  return (
    <form className="xp-controls-panel" noValidate onSubmit={apply}>
      <div>
        <label className="label" htmlFor="taylor-custom-expression">Function f(x)</label>
        <input
          className={`input${expressionError ? ' is-invalid' : ''}`}
          id="taylor-custom-expression"
          type="text"
          value={expression}
          placeholder="sin(x) + x^2"
          autoCapitalize="none"
          spellCheck={false}
          required
          onChange={event => {
            setExpression(event.currentTarget.value)
            setErrors({})
          }}
          aria-invalid={Boolean(expressionError)}
          aria-describedby={`taylor-custom-syntax${expressionError ? ' taylor-custom-expression-error' : ''}`}
        />
        <span className="helper-text" id="taylor-custom-syntax">Try sin(x), 2x + 1, or exp(x) for e to the x.</span>
        {expressionError && (
          <div className="error-text" id="taylor-custom-expression-error" role="alert">{expressionError}</div>
        )}
      </div>
      <div>
        <label className="label" htmlFor="taylor-custom-center">Center (a)</label>
        <input
          className={`input${centerError ? ' is-invalid' : ''}`}
          id="taylor-custom-center"
          type="number"
          step="any"
          inputMode="decimal"
          value={centerInput}
          required
          onChange={event => {
            setCenterInput(event.currentTarget.value)
            setErrors(current => ({ expressionError: current.expressionError }))
          }}
          aria-invalid={Boolean(centerError)}
          aria-describedby={centerError ? 'taylor-custom-center-error' : undefined}
        />
        {centerError && (
          <div className="error-text" id="taylor-custom-center-error" role="alert">{centerError}</div>
        )}
      </div>
      <div className="xp-controls-panel__actions">
        <button className="btn" type="submit">Apply</button>
      </div>
      <div className="helper-text" role="status">{isApplied && 'Custom function plotted.'}</div>
    </form>
  )
}

function canUseView({ xMin, xMax, yMin, yMax }: View): boolean {
  return xMin < xMax && yMin < yMax && Number.isFinite(xMax - xMin) && Number.isFinite(yMax - yMin)
}

export default function TaylorSeriesExplorer() {
  const [{ example, order, probeInput, view, defaultView }, setState] = useState<{
    example: TaylorExample
    order: number
    probeInput: string
    view: View
    defaultView: View
  }>({
    example: EXPONENTIAL_EXAMPLE,
    order: 0,
    probeInput: String(EXPONENTIAL_EXAMPLE.initialProbe),
    view: EXPONENTIAL_EXAMPLE.view,
    defaultView: EXPONENTIAL_EXAMPLE.view,
  })
  const [orderDraft, setOrderDraft] = useState<string | null>(null)
  const [editingCustomFunction, setEditingCustomFunction] = useState(false)
  const [customExample, setCustomExample] = useState<CustomTaylorExample | null>(null)
  const { center, coefficients } = example
  const preset = example.kind === 'preset' ? example : undefined
  const { convergence, domain, testPoints } = preset ?? {}
  const centerTex = taylorNumberTex(center)
  const maxOrder = coefficients.length - 1
  const canCompareCenters = !editingCustomFunction && example.evaluate === Math.exp
  const viewMoved = !sameView(view, defaultView)
  const { plane, functionPath } = useMemo(() => {
    const plane = createTaylorPlane(view)
    return { plane, functionPath: taylorFunctionPath(example, plane) }
  }, [example, view])
  const centerX = plane.mapX(center)
  const polynomialPath = useMemo(
    () => curvePath(samplePoints(plane, x => evaluateTaylorPolynomial(x, center, coefficients, order)), plane),
    [plane, center, coefficients, order],
  )
  const derivativeTex = order === 0 ? 'f(' + centerTex + ')' : 'f^{(' + order + ')}(' + centerTex + ')'
  const coefficientTex = (coefficients[order] < 0 ? '-' : '') + taylorTermTex(example, order, false)
  const termDescription = coefficients[order] === 0
    ? (order === 0
      ? 'The function value at the center is zero, so the starting polynomial is zero.'
      : `The derivative of order ${order} at the center is zero. Adding zero leaves the polynomial and graph unchanged.`)
    : (termDescriptions[order] ?? `This term matches the derivative of order ${order} at the center.`)
  // Skip earlier zero terms while keeping the current step visible even when its coefficient is zero.
  const visiblePowers = coefficients.slice(0, order + 1).flatMap((coefficient, power) => (
    coefficient !== 0 || power === order ? [power] : []
  ))
  const compactEquation = order > fullPolynomialOrder
  const displayedPowers = compactEquation ? [...visiblePowers.slice(0, 3), order] : visiblePowers
  const coefficientRelation = taylorTermIsRounded(example, order) ? '\\approx' : '='
  const polynomialRelation = displayedPowers.some(power => taylorTermIsRounded(example, power)) ? '\\approx' : '='
  const probeX = probeInput === '' ? NaN : Number(probeInput)
  const hasProbe = Number.isFinite(probeX)
  const probeArgument = taylorNumberTex(probeX)
  const functionValue = hasProbe && domain?.contains(probeX) !== false ? example.evaluate(probeX) : NaN
  const functionDefined = !Number.isNaN(functionValue)
  const testPointNote = example.id === 'geometric'
    ? geometricNotes[geometricSeriesBehavior(probeX)]
    : testPoints?.find(({ x }) => x === probeX)?.note
  const convergenceNote = testPointNote ?? (convergence && (convergence.contains(probeX)
    ? 'The series converges at this test point.'
    : 'The series diverges at this test point.'))
  const polynomialValue = evaluateTaylorPolynomial(probeX, center, coefficients, order)
  const absoluteError = taylorAbsoluteError(example, probeX, order, functionValue, polynomialValue)
  const errorValue = absoluteError === null
    ? 'Below numerical precision'
    : formatProbeValue(absoluteError, scientificErrorThreshold)
  const probeReadings = [
    { label: 'Function', value: functionDefined ? probeEvaluation(`f(${probeArgument})`, functionValue) : 'Undefined' },
    { label: 'Polynomial', value: probeEvaluation(`P_{${order}}(${probeArgument})`, polynomialValue) },
    { label: 'Absolute error', value: functionDefined ? errorValue : 'Undefined' },
  ]
  const showProbe = probeX >= plane.xMin && probeX <= plane.xMax
  const probePlotX = plane.mapX(probeX)
  const probeHandleY = clamp(plane.mapY(0), plane.margin.top + 10, plane.margin.top + plane.plotHeight - 10)
  const probeFunctionY = Number.isFinite(functionValue) ? plane.mapY(clamp(functionValue, plane.yMin, plane.yMax)) : NaN
  const probePolynomialY = Number.isFinite(polynomialValue) ? plane.mapY(clamp(polynomialValue, plane.yMin, plane.yMax)) : NaN
  const probeAlignmentY = Number.isFinite(probeFunctionY) ? probeFunctionY : probePolynomialY
  const probeDecimals = Math.max(2, 2 - Math.floor(Math.log10(plane.xStep ?? 1)))

  const panPlot = useCallback((dx: number, dy: number) => {
    setState(current => {
      const view = panView(current.view, dx, dy)
      return canUseView(view) ? { ...current, view } : current
    })
  }, [])

  const zoomPlot = useCallback((factor: number, anchor?: Point, axis: ZoomAxis = 'both') => {
    setState(current => {
      const { xMin, xMax, yMin, yMax } = current.view
      const fixedPoint = anchor
        ? { x: clamp(anchor.x, xMin, xMax), y: clamp(anchor.y, yMin, yMax) }
        : { x: xMin + (xMax - xMin) / 2, y: yMin + (yMax - yMin) / 2 }
      const nextView = zoomView(current.view, factor, fixedPoint, axis)
      return !canUseView(nextView) || sameView(current.view, nextView) ? current : { ...current, view: nextView }
    })
  }, [])

  function showExample(selected: TaylorExample) {
    setOrderDraft(null)
    setState(current => {
      if (current.example.evaluate === Math.exp && selected.evaluate === Math.exp) {
        return { ...current, example: selected }
      }
      return {
        example: selected,
        order: 0,
        probeInput: String(selected.initialProbe),
        view: selected.view,
        defaultView: selected.view,
      }
    })
  }

  function selectExample(id: string) {
    setEditingCustomFunction(id === 'custom')
    const selected = id === 'custom' ? customExample : TAYLOR_EXAMPLES.find(preset => preset.id === id)
    if (selected && selected !== example) showExample(selected)
  }

  function applyCustomExample(selected: CustomTaylorExample) {
    setCustomExample(selected)
    showExample(selected)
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
            </div>
          </div>
        </section>

        <div className="xp-layout">
          <aside className="xp-sidebar" aria-labelledby="taylor-controls-heading">
            <section className="panel xp-controls-panel">
              <h2 className="h6 eyebrow" id="taylor-controls-heading">Controls</h2>
              <div>
                <label className="label" htmlFor="taylor-example">Function</label>
                <select
                  className="select"
                  id="taylor-example"
                  value={editingCustomFunction ? 'custom' : example.id}
                  onChange={event => selectExample(event.target.value)}
                  aria-describedby={canCompareCenters ? 'taylor-center-hint' : undefined}
                >
                  {TAYLOR_EXAMPLES.map(preset => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
                  <option value="custom">Custom function</option>
                </select>
                {canCompareCenters && (
                  <span className="helper-text" id="taylor-center-hint">Switch between the two exponential examples to compare centers at the same order and test point.</span>
                )}
              </div>
              <div hidden={!editingCustomFunction}>
                <CustomFunctionEditor applied={customExample} onApply={applyCustomExample} />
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
                <div className="taylor-order-range-labels" aria-hidden="true">
                  <span>0</span>
                  <span>{maxOrder}</span>
                </div>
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
                <label className="label" htmlFor="taylor-probe-x">Test point (x)</label>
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
                <span className="helper-text" id="taylor-probe-hint">Click the graph or drag the blue handle to move the test point.</span>
                {testPoints && (
                  <div className="xp-controls-panel__actions" role="group" aria-label="Suggested test points">
                    {testPoints.map(({ x }) => (
                      <button className="btn btn--outline btn--sm" type="button" key={x} onClick={() => setProbeInput(String(x))}>
                        x = {String(x).replace('-', '−')}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </aside>

          <div className="xp-center">
            <PlotFrame label="Coordinate Plane">
              <CoordinatePlane
                key={example.id}
                plane={plane}
                id="taylor-graph"
                title={example.kind === 'custom' ? example.source + ' and its Taylor polynomial' : example.label + ' and its Taylor polynomial'}
                desc={`The dashed function curve and the solid Taylor polynomial through order ${order} meet at the expansion center, x equals ${center}. Drag to pan, scroll or use the buttons to zoom, and drag the blue handle to move the test point.`}
                onPlotSelect={({ x }) => {
                  const rounded = roundTo(x, probeDecimals)
                  setProbeInput(String(clamp(Number.isFinite(rounded) ? rounded : x, plane.xMin, plane.xMax)))
                }}
                onPan={panPlot}
                onZoom={zoomPlot}
                wheelZoomSensitivity={0.0045}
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
                  <g aria-hidden="true" data-plot-select-handle="" className="xp-graph__probe">
                    {Number.isFinite(probeAlignmentY) && (
                      <line
                        x1={probePlotX}
                        x2={probePlotX}
                        y1={probeHandleY}
                        y2={probeAlignmentY}
                        stroke="var(--hw-secondary-blue)"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                        pointerEvents="none"
                      />
                    )}
                    {Number.isFinite(probeFunctionY) && Number.isFinite(probePolynomialY) && (
                      <line
                        x1={probePlotX}
                        x2={probePlotX}
                        y1={probeFunctionY}
                        y2={probePolynomialY}
                        className="xp-graph__probe-gap"
                      />
                    )}
                    {inPlane(plane, { x: probeX, y: functionValue }) && (
                      <circle cx={probePlotX} cy={plane.mapY(functionValue)} r={6} className="xp-graph__point xp-graph__point--parent" />
                    )}
                    {inPlane(plane, { x: probeX, y: polynomialValue }) && (
                      <circle cx={probePlotX} cy={plane.mapY(polynomialValue)} r={6} className="xp-graph__point xp-graph__point--transformed" />
                    )}
                    <circle cx={probePlotX} cy={probeHandleY} r={9} className="xp-graph__probe-handle" />
                    <circle cx={probePlotX} cy={probeHandleY} r={20} fill="transparent" />
                  </g>
                )}
              </CoordinatePlane>

              <div className="xp-plot-foot taylor-plot-foot">
                <Legend
                  items={[
                    { kind: 'parent', label: example.kind === 'custom' ? 'Custom function' : <Tex tex={'f(x) = ' + example.functionTex} /> },
                    { kind: 'transformed', label: <Tex tex={`P_{${order}}(x)`} /> },
                    { kind: 'guide', label: <>Center <Tex tex={'x = ' + centerTex} /></> },
                  ]}
                />
                <div className="xp-view-controls">
                  <p className="xp-view-controls__hint">Drag to pan · Scroll to zoom</p>
                  <div className="xp-seg" role="group" aria-label="Manual zoom">
                    <button type="button" className="xp-seg__btn" aria-label="Zoom in" onClick={() => zoomPlot(1 / zoomStep)}>+</button>
                    <button type="button" className="xp-seg__btn" aria-label="Zoom out" onClick={() => zoomPlot(zoomStep)}>−</button>
                  </div>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm xp-view-controls__reset"
                    disabled={!viewMoved}
                    onClick={() => setState(current => ({ ...current, view: current.defaultView }))}
                  >
                    Reset view
                  </button>
                </div>
              </div>
            </PlotFrame>
          </div>

          <aside className="xp-insights" aria-labelledby="taylor-results-heading">
            <section className="panel xp-insights-panel">
              <h2 className="h6 eyebrow" id="taylor-results-heading">Results</h2>
              <section className="xp-info-section">
                <h3 className="xp-info-section__title">Taylor polynomial</h3>
                <div className="xp-equation-strip xp-equation-strip--wrap">
                  <Tex tex={'P_{' + order + '}(x) ' + polynomialRelation} />
                  {displayedPowers.map((power, index) => {
                    const sign = coefficients[power] < 0 ? '-' : '+'
                    const prefix = index === 0 ? (sign === '-' ? '-' : '') : `{}${sign}`
                    return (
                      <span key={power} className="xp-equation-strip__cell">
                        {compactEquation && power === order && <Tex tex="{}+\cdots" />}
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
                <Tex tex={'\\frac{' + derivativeTex + '}{' + order + '!} ' + coefficientRelation + ' ' + coefficientTex} />
                <p className="xp-insights__note">{termDescription}</p>
              </section>
              <section className="xp-info-section">
                <h3 className="xp-info-section__title">At the test point</h3>
                <div
                  className={example.kind === 'custom' ? 'xp-equation-strip taylor-custom-formula' : 'xp-equation-strip'}
                  role="math"
                  aria-label={example.kind === 'custom' ? 'Function formula: ' + example.source : 'Function formula for ' + example.label}
                  tabIndex={example.kind === 'custom' ? 0 : undefined}
                >
                  <Tex tex={`f(x) = ${example.functionTex}`} />
                </div>
                <div aria-live="polite" aria-atomic="true">
                  {hasProbe && <span className="sr-only">At x = {probeX}.</span>}
                  {probeReadings.map(({ label, value }) => (
                    <div className="xp-info-row" key={label}>
                      <span className="xp-info-row__label">{label}</span>
                      <span className="xp-info-row__value">{hasProbe ? value : '—'}</span>
                    </div>
                  ))}
                  <div className="xp-info-row">
                    <span className="xp-info-row__label">Convergence interval</span>
                    <span className="xp-info-row__value">{convergence ? <Tex tex={convergence.tex} /> : 'Undetermined'}</span>
                  </div>
                  {hasProbe && domain && !functionDefined && (
                    <p className="xp-insights__note">
                      {domain.explanation} The polynomial still has a value here, and absolute error needs both values.
                    </p>
                  )}
                  {hasProbe && convergenceNote && <p className="xp-insights__note">{convergenceNote}</p>}
                </div>
              </section>
            </section>
          </aside>
        </div>

        <section className="panel taylor-definition" aria-labelledby="taylor-definition-heading">
          <h2 className="h5" id="taylor-definition-heading">What is a Taylor series?</h2>
          <p>
            A Taylor series uses a function’s value and derivatives at one point, called the <strong>center</strong>,
            to build an infinite sum. If the center is <Tex tex="a" />, the terms use powers of <Tex tex="x-a" />.
          </p>
          <div
            className="xp-equation-strip xp-equation-strip--wrap"
            role="math"
            aria-label="f of a, plus f prime of a times x minus a, plus f double prime of a over two factorial times the square of x minus a, plus f triple prime of a over three factorial times the cube of x minus a, plus higher-order terms, equals the sum from n equals zero to infinity of the nth derivative of f at a divided by n factorial, times x minus a raised to the nth power"
          >
            <Tex tex="f(a)" />
            <Tex tex="{}+f'(a)(x-a)" />
            <Tex tex="{}+\frac{f''(a)}{2!}(x-a)^2" />
            <Tex tex="{}+\frac{f'''(a)}{3!}(x-a)^3" />
            <Tex tex="{}+\cdots" />
            <Tex tex="\displaystyle {}= \sum_{n=0}^{\infty} \frac{f^{(n)}(a)}{n!}(x-a)^n" />
          </div>
          <p>
            Here, <Tex tex="f^{(0)}(a) = f(a)" />. The cubic Taylor polynomial matches the function’s value, slope,
            second derivative, and third derivative at the center.
          </p>
          <p>
            Keeping finitely many terms gives a <strong>Taylor polynomial</strong>, which lets you estimate the
            function’s value near the center with simple arithmetic.
          </p>
          <p>
            For example, the quadratic Taylor polynomial
            for <Tex tex="e^x" /> centered at zero is <Tex tex="1+x+\frac{x^2}{2}" />, giving <Tex tex="e^{0.1}\approx 1.105" />.
          </p>
          <h3 className="h5">What is error estimation?</h3>
          <p>
            <strong>Error estimation</strong> tells you how far a Taylor polynomial’s prediction could be from the
            actual function value. An <strong>error bound</strong> gives an upper limit on that difference, even
            when you don’t know the actual value.
          </p>
          <p>
            When both values are available, the widget calculates the <strong>absolute error</strong>,{' '}
            <Tex tex="|f(x)-P_n(x)|" />. This is the vertical distance between
            the two curves at the test point.
          </p>
          <h3 className="h5">What is convergence?</h3>
          <p>
            At a fixed test point, a Taylor series <strong>converges</strong> if its partial sums{' '}
            <Tex tex="P_n(x)" /> approach a finite limit as you keep adding terms.
            When the limit equals <Tex tex="f(x)" />, the absolute error approaches zero.
          </p>
          <p>
            The <strong>interval of convergence</strong> is the set of x-values where the series converges,
            including any endpoints where it converges.
          </p>
          <p><strong>Try the Geometric example</strong> and raise the order at each test point.</p>
          <ul>
            <li>At <Tex tex="x=0.5" />, the series converges and the absolute error shrinks.</li>
            <li>At <Tex tex="x=1.2" />, the series diverges and the absolute error grows.</li>
          </ul>
        </section>
      </div>
    </main>
  )
}
