import { createPlane, curvePath, niceStep, samplePoints, type Plane, type View } from '../../../utils/plane'

type Fraction = { numerator: bigint; denominator: bigint }
type ConvergenceInterval = { tex: string; contains: (x: number) => boolean }
type TestPoint = { x: number; note?: string }

type ExampleConfig = {
  id: string
  label: string
  functionTex: string
  evaluate: (x: number) => number
  center: number
  initialProbe: number
  view: View
  terms: readonly Fraction[]
  convergence: ConvergenceInterval
  testPoints?: readonly TestPoint[]
  factor?: { value: number; tex: string }
  binomialTwiceExponent?: 1 | -1
  domain?: { contains: (x: number) => boolean; explanation: string; lowerBound?: number }
  discontinuity?: number
  terminates?: boolean
}

type TaylorExample = ExampleConfig & { coefficients: readonly number[] }

const plotGeometry = { width: 760, height: 520, margin: { top: 18, right: 18, bottom: 36, left: 42 } }
const { width, height, margin } = plotGeometry
const plotAspectRatio = (width - margin.left - margin.right) / (height - margin.top - margin.bottom)

export const fullPolynomialOrder = 12
const maxOrder = 50
const factorials = [1n]
for (let order = 1; order <= maxOrder; order += 1) factorials.push(BigInt(order) * factorials[order - 1])

function fraction(numerator: number | bigint, denominator: number | bigint = 1): Fraction {
  return { numerator: BigInt(numerator), denominator: BigInt(denominator) }
}

function binomialTerms(twiceExponent: 1 | -1) {
  const terms = [fraction(1)]
  for (let order = 1; order <= maxOrder; order += 1) {
    const last = terms[order - 1]
    // c_n = c_(n−1) · (p − n + 1) / n. Reduce before computing the next term.
    const numerator = last.numerator * BigInt(twiceExponent - 2 * (order - 1))
    const denominator = last.denominator * BigInt(2 * order)
    let divisor = numerator < 0n ? -numerator : numerator
    let remainder = denominator
    while (remainder !== 0n) [divisor, remainder] = [remainder, divisor % remainder]
    terms.push(fraction(numerator / divisor, denominator / divisor))
  }
  return { terms, binomialTwiceExponent: twiceExponent }
}

function createExample(config: ExampleConfig): TaylorExample {
  const { xMin, xMax, yMin, yMax } = config.view
  const xSpan = xMax - xMin
  const ySpan = yMax - yMin
  // Expand the shorter axis to keep the full preset window at equal unit scales.
  const xPadding = Math.max(0, (ySpan * plotAspectRatio - xSpan) / 2)
  const yPadding = Math.max(0, (xSpan / plotAspectRatio - ySpan) / 2)
  return {
    ...config,
    view: { xMin: xMin - xPadding, xMax: xMax + xPadding, yMin: yMin - yPadding, yMax: yMax + yPadding },
    coefficients: config.terms.map(({ numerator, denominator }) => (
      (config.factor?.value ?? 1) * Number(numerator) / Number(denominator)
    )),
  }
}

const exponentialTerms = factorials.map(factorial => fraction(1, factorial))
const exponentialView = { xMin: -3, xMax: 3, yMin: -2, yMax: 6 }
const trigonometricView = { xMin: -4, xMax: 4, yMin: -2, yMax: 2 }
const logarithmicView = { xMin: -2, xMax: 3, yMin: -3, yMax: 3 }
const positiveBase = (x: number) => x > -1
const allReal: ConvergenceInterval = { tex: '(-\\infty,\\infty)', contains: Number.isFinite }
const openInterval: ConvergenceInterval = { tex: '(-1,1)', contains: x => -1 < x && x < 1 }
const rightClosedInterval: ConvergenceInterval = { tex: '(-1,1]', contains: x => -1 < x && x <= 1 }
const closedInterval: ConvergenceInterval = { tex: '[-1,1]', contains: x => -1 <= x && x <= 1 }

export const EXPONENTIAL_EXAMPLE = createExample({
  id: 'exponential', label: 'Exponential · eˣ at 0 (Maclaurin)', functionTex: 'e^x',
  evaluate: Math.exp, center: 0, initialProbe: 1, view: exponentialView, terms: exponentialTerms,
  convergence: allReal,
})

export const TAYLOR_EXAMPLES = [
  EXPONENTIAL_EXAMPLE,
  createExample({
    id: 'shifted-exponential', label: 'Exponential · eˣ at 1', functionTex: 'e^x',
    evaluate: Math.exp, center: 1, initialProbe: 2,
    view: { xMin: -2, xMax: 4, yMin: -2, yMax: 10 },
    terms: exponentialTerms, factor: { value: Math.E, tex: 'e' },
    convergence: allReal,
  }),
  createExample({
    id: 'sine', label: 'Sine · sin(x)', functionTex: '\\sin x',
    evaluate: Math.sin, center: 0, initialProbe: 1, view: trigonometricView,
    terms: factorials.map((factorial, order) => fraction([0, 1, 0, -1][order % 4], factorial)),
    convergence: allReal,
  }),
  createExample({
    id: 'cosine', label: 'Cosine · cos(x)', functionTex: '\\cos x',
    evaluate: Math.cos, center: 0, initialProbe: 1, view: trigonometricView,
    terms: factorials.map((factorial, order) => fraction([1, 0, -1, 0][order % 4], factorial)),
    convergence: allReal,
  }),
  createExample({
    id: 'geometric', label: 'Geometric · 1/(1 − x)', functionTex: '\\frac{1}{1-x}',
    evaluate: x => 1 / (1 - x), center: 0, initialProbe: 0.5,
    view: { xMin: -2, xMax: 2, yMin: -6, yMax: 6 },
    terms: factorials.map(() => fraction(1)), discontinuity: 1,
    domain: { contains: x => x !== 1, explanation: 'At x = 1, the denominator 1 − x is zero.' },
    convergence: openInterval,
    testPoints: [{ x: 0.5 }, { x: -1 }, { x: 1.2 }],
  }),
  createExample({
    id: 'logarithmic', label: 'Logarithmic · ln(1 + x)', functionTex: '\\ln(1+x)',
    evaluate: Math.log1p, center: 0, initialProbe: 0.5, view: logarithmicView,
    terms: factorials.map((_, order) => order === 0 ? fraction(0) : fraction(order % 2 ? 1 : -1, order)),
    domain: { contains: positiveBase, explanation: 'The logarithm requires 1 + x to be positive.', lowerBound: -1 },
    convergence: rightClosedInterval,
    testPoints: [
      { x: -1, note: 'At x = −1, the terms form the negative harmonic series, which diverges.' },
      { x: 1, note: 'At x = 1, the alternating harmonic series converges to ln(2).' },
      { x: 1.2 },
    ],
  }),
  createExample({
    id: 'arctangent', label: 'Arctangent · arctan(x)', functionTex: '\\arctan x',
    evaluate: Math.atan, center: 0, initialProbe: 0.75,
    view: { ...exponentialView, yMax: 2 },
    terms: factorials.map((_, order) => fraction([0, 1, 0, -1][order % 4], order || 1)),
    convergence: closedInterval,
    testPoints: [
      { x: -1, note: 'At x = −1, the nonzero terms alternate and shrink to zero. The series converges to −π/4.' },
      { x: 1, note: 'At x = 1, the nonzero terms alternate and shrink to zero. The series converges to π/4.' },
      { x: 1.2 },
    ],
  }),
  createExample({
    id: 'binomial-square-root', label: 'Binomial · √(1 + x)', functionTex: '\\sqrt{1+x}',
    evaluate: x => Math.sqrt(1 + x), center: 0, initialProbe: 0.5,
    view: { ...logarithmicView, yMin: -1 }, ...binomialTerms(1),
    domain: { contains: x => x >= -1, explanation: 'The square root requires 1 + x to be zero or positive.', lowerBound: -1 },
    convergence: closedInterval,
    testPoints: [
      { x: -1, note: 'The series converges to 0 at the left endpoint.' },
      { x: 1, note: 'The series converges to √2 at the right endpoint.' },
      { x: 1.2 },
    ],
  }),
  createExample({
    id: 'binomial-reciprocal-root', label: 'Binomial · 1/√(1 + x)', functionTex: '\\frac{1}{\\sqrt{1+x}}',
    evaluate: x => 1 / Math.sqrt(1 + x), center: 0, initialProbe: 0.5,
    view: { ...logarithmicView, yMin: -1, yMax: 4 }, ...binomialTerms(-1),
    domain: { contains: positiveBase, explanation: 'The square root in the denominator requires 1 + x to be positive.', lowerBound: -1 },
    convergence: rightClosedInterval,
    testPoints: [
      { x: -1, note: 'At x = −1, the series diverges and its partial sums grow without bound.' },
      { x: 1, note: 'At x = 1, the terms alternate and shrink to zero. The series converges to 1/√2.' },
      { x: 1.2 },
    ],
  }),
  createExample({
    id: 'polynomial', label: 'Polynomial · 1 + x + x²', functionTex: '1+x+x^2',
    evaluate: x => 1 + x * (1 + x), center: 0, initialProbe: 1,
    view: { ...exponentialView, yMin: -1, yMax: 8 }, terms: [fraction(1), fraction(1), fraction(1)],
    terminates: true,
    convergence: allReal,
  }),
] as const

export function createTaylorPlane(view: View): Plane {
  const xSpan = view.xMax - view.xMin
  const ySpan = view.yMax - view.yMin
  const xStep = niceStep(xSpan)
  const equalScale = Math.abs(xSpan / ySpan - plotAspectRatio) < 1e-9
  return createPlane({ ...plotGeometry, ...view, xStep, yStep: equalScale ? xStep : niceStep(ySpan) })
}

export function taylorFunctionPath(example: TaylorExample, plane: Plane): string {
  const { domain, discontinuity } = example
  const xMin = Math.max(plane.xMin, domain?.lowerBound ?? plane.xMin)
  if (xMin > plane.xMax) return ''
  const points = samplePoints({ ...plane, xMin }, x => domain?.contains(x) === false ? NaN : example.evaluate(x))
  if (discontinuity === undefined) return curvePath(points, plane)
  return [
    curvePath(points.filter(({ x }) => x < discontinuity), plane),
    curvePath(points.filter(({ x }) => x > discontinuity), plane),
  ].join(' ')
}

/** Behavior of the geometric series 1 + x + x² + … at a finite x. */
export function geometricSeriesBehavior(x: number) {
  if (x === 0) return 'center'
  if (x === -1) return 'left-endpoint'
  if (x === 1) return 'right-endpoint'
  return Math.abs(x) < 1 ? 'converges' : 'diverges'
}

export function taylorTermTex(example: TaylorExample, order: number, includePower = true): string {
  const { numerator, denominator } = example.terms[order]
  if (numerator === 0n) return '0'

  const offset = example.center === 0 ? 'x' : `\\left(x-${example.center}\\right)`
  const power = includePower && order > 0 ? (order === 1 ? offset : `${offset}^{${order}}`) : ''
  const factors = `${example.factor?.tex ?? ''}${power}`
  if (order > fullPolynomialOrder && example.binomialTwiceExponent !== undefined) {
    const exponent = `${example.binomialTwiceExponent === -1 ? '-' : ''}\\tfrac{1}{2}`
    return `\\left|\\binom{${exponent}}{${order}}\\right|${factors}`
  }

  const absoluteNumerator = numerator < 0n ? -numerator : numerator
  const top = absoluteNumerator === 1n && factors ? factors : `${absoluteNumerator}${factors}`
  const bottom = order > fullPolynomialOrder && denominator === factorials[order] ? `${order}!` : denominator
  return denominator === 1n ? top : `\\frac{${top}}{${bottom}}`
}

/** Evaluate the partial sum through the given order using Horner's method in x − center. */
export function evaluateTaylorPolynomial(
  x: number,
  center: number,
  coefficients: readonly number[],
  order: number,
): number {
  if (!Number.isInteger(order) || order < 0 || order >= coefficients.length) {
    throw new RangeError(`Order must be an integer from 0 to ${coefficients.length - 1}.`)
  }

  const offset = x - center
  let value = coefficients[order]
  for (let power = order - 1; power >= 0; power -= 1) {
    value = value * offset + coefficients[power]
  }
  return value
}

function exponentialTail(offset: number, order: number, valueAtCenter: number): number {
  let term = valueAtCenter
  for (let power = 1; power <= order + 1; power += 1) term *= offset / power

  let tail = term
  for (let power = order + 2; ; power += 1) {
    term *= offset / power
    const next = tail + term
    if (next === tail) return tail
    tail = next
  }
}

/** A null error means the displayed values agree within numerical precision. */
export function taylorAbsoluteError(
  example: TaylorExample,
  x: number,
  order: number,
  functionValue: number,
  polynomialValue: number,
): number | null {
  const difference = Math.abs(functionValue - polynomialValue)
  if (!Number.isFinite(difference) || x === example.center) return difference

  const offset = x - example.center
  if (example.evaluate === Math.exp && Math.abs(offset) <= 1) {
    // Sum the omitted terms directly to avoid subtracting nearly equal values.
    const error = Math.abs(exponentialTail(offset, order, example.coefficients[0]))
    return error > 0 ? error : null
  }

  if (example.terminates) {
    let tail = 0
    for (let power = example.coefficients.length - 1; power > order; power -= 1) {
      tail = tail * offset + example.coefficients[power]
    }
    if (tail === 0) return 0
    return Math.abs(tail * offset ** (order + 1)) || null
  }

  return difference > 0 ? difference : null
}
