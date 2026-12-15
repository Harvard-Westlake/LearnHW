import { describe, expect, it } from 'vitest'
import { panView, zoomView } from '../../../utils/plane'
import { createTaylorPlane, evaluateTaylorPolynomial, EXPONENTIAL_EXAMPLE, geometricSeriesBehavior, TAYLOR_EXAMPLES, taylorAbsoluteError, taylorFunctionPath, taylorTermTex } from './math'

describe('exponential Taylor example', () => {
  const { center, coefficients, evaluate, initialProbe } = EXPONENTIAL_EXAMPLE

  it('has coefficients 1/n! through order 50', () => {
    expect(coefficients).toHaveLength(51)
    expect(coefficients.slice(0, 13)).toEqual([
      1, 1, 1 / 2, 1 / 6, 1 / 24, 1 / 120, 1 / 720, 1 / 5040,
      1 / 40320, 1 / 362880, 1 / 3628800, 1 / 39916800, 1 / 479001600,
    ])
    const factorial50 = 30414093201713378043612608166064768844377641568960512000000000000n
    expect(EXPONENTIAL_EXAMPLE.terms[50].denominator).toBe(factorial50)
    expect(coefficients[50]).toBe(1 / Number(factorial50))
    expect(taylorTermTex(EXPONENTIAL_EXAMPLE, 50)).toBe('\\frac{x^{50}}{50!}')
  })

  it.each([
    [0, 1],
    [1, 2],
    [2, 2.5],
  ])('gives the order-%i estimate %s at the initial probe', (order, expected) => {
    expect(initialProbe).toBe(1)
    expect(evaluateTaylorPolynomial(initialProbe, center, coefficients, order)).toBe(expected)
  })

  it('matches the first three polynomials away from the initial probe', () => {
    const x = -0.5
    expect(evaluateTaylorPolynomial(x, center, coefficients, 0)).toBe(1)
    expect(evaluateTaylorPolynomial(x, center, coefficients, 1)).toBe(1 + x)
    expect(evaluateTaylorPolynomial(x, center, coefficients, 2)).toBe(1 + x + x ** 2 / 2)
  })

  it.each([-1, 0, 1])('approximates e^x through order 12 at x = %s', x => {
    expect(evaluateTaylorPolynomial(x, center, coefficients, 12)).toBeCloseTo(evaluate(x), 9)
  })
})

describe('Taylor polynomial evaluation', () => {
  it('uses the offset from the center and preserves zero coefficients', () => {
    // 1 + 2(x − 3)^2 at x = 5.
    const coefficients = [1, 0, 2]
    expect(evaluateTaylorPolynomial(5, 3, coefficients, 1)).toBe(1)
    expect(evaluateTaylorPolynomial(5, 3, coefficients, 2)).toBe(9)
  })

  it.each([-1, 1.5, 3])('rejects an unavailable order (%s)', order => {
    expect(() => evaluateTaylorPolynomial(1, 0, [1, 1, 0.5], order)).toThrow(RangeError)
  })
})

describe('Taylor approximation error', () => {
  const shiftedExponential = TAYLOR_EXAMPLES.find(example => example.id === 'shifted-exponential')!

  it.each([
    { example: EXPONENTIAL_EXAMPLE, x: 0.2, order: 12, expected: 1.33460429250331e-19 },
    { example: shiftedExponential, x: 0.75, order: 12, expected: 6.39055385774376e-18 },
    { example: EXPONENTIAL_EXAMPLE, x: 0.2, order: 50, expected: 1.45733096259760e-102 },
  ])('retains the order-$order exponential remainder at x = $x', ({ example, x, order, expected }) => {
    const polynomial = evaluateTaylorPolynomial(x, example.center, example.coefficients, order)
    const error = taylorAbsoluteError(example, x, order, example.evaluate(x), polynomial)
    expect(error).toBeGreaterThan(0)
    expect((error ?? 0) / expected).toBeCloseTo(1, 12)
  })

  it('reserves zero for known exact matches when subtraction rounds to zero', () => {
    const cosine = TAYLOR_EXAMPLES.find(example => example.id === 'cosine')!
    const polynomial = TAYLOR_EXAMPLES.find(example => example.id === 'polynomial')!
    expect(taylorAbsoluteError(cosine, 0, 0, 1, 1)).toBe(0)
    expect(taylorAbsoluteError(cosine, 1e-9, 0, 1, 1)).toBeNull()
    expect(taylorAbsoluteError(polynomial, -1, 0, 1, 1)).toBe(0)
    expect(taylorAbsoluteError(polynomial, 1, 2, 3, 3)).toBe(0)
  })

  it('evaluates the omitted terms of a terminating polynomial directly', () => {
    const polynomial = TAYLOR_EXAMPLES.find(example => example.id === 'polynomial')!
    const x = 1e-9
    expect(taylorAbsoluteError(polynomial, x, 1, 1 + x, 1 + x)).toBe(x ** 2)
  })
})

describe('Taylor example presets', () => {
  it.each(TAYLOR_EXAMPLES)('$label has the expected order limit', example => {
    expect(example.coefficients).toHaveLength(example.terminates ? 3 : 51)
  })

  it.each([
    ['shifted-exponential', [Math.E, Math.E, Math.E / 2, Math.E / 6]],
    ['sine', [0, 1, 0, -1 / 6]],
    ['cosine', [1, 0, -1 / 2, 0]],
    ['geometric', [1, 1, 1, 1]],
    ['logarithmic', [0, 1, -1 / 2, 1 / 3]],
    ['arctangent', [0, 1, 0, -1 / 3]],
    ['binomial-square-root', [1, 1 / 2, -1 / 8, 1 / 16, -5 / 128]],
    ['binomial-reciprocal-root', [1, -1 / 2, 3 / 8, -5 / 16, 35 / 128]],
    ['polynomial', [1, 1, 1]],
  ] as const)('has the expected starting coefficients for %s', (id, expected) => {
    const example = TAYLOR_EXAMPLES.find(preset => preset.id === id)
    expect(example?.coefficients.slice(0, expected.length)).toEqual(expected)
  })

  it.each(TAYLOR_EXAMPLES)('$label approximates the function near its center', example => {
    const { center, coefficients, evaluate } = example
    const x = center + 0.2
    expect(evaluateTaylorPolynomial(x, center, coefficients, coefficients.length - 1)).toBeCloseTo(evaluate(x), 8)
    expect(evaluateTaylorPolynomial(center, center, coefficients, 0)).toBeCloseTo(evaluate(center), 12)
  })

  it('typesets exact terms with the shifted basis and reduced binomial fractions', () => {
    const shifted = TAYLOR_EXAMPLES.find(preset => preset.id === 'shifted-exponential')!
    const squareRoot = TAYLOR_EXAMPLES.find(preset => preset.id === 'binomial-square-root')!
    expect(taylorTermTex(shifted, 0)).toBe('e')
    expect(taylorTermTex(shifted, 2)).toBe('\\frac{e\\left(x-1\\right)^{2}}{2}')
    expect(taylorTermTex(squareRoot, 2)).toBe('\\frac{x^{2}}{8}')
    expect(taylorTermTex(squareRoot, 4, false)).toBe('\\frac{5}{128}')
  })

  it.each([
    ['binomial-square-root', -127388061294904284513652143n, '\\tfrac{1}{2}'],
    ['binomial-reciprocal-root', 12611418068195524166851562157n, '-\\tfrac{1}{2}'],
  ] as const)('keeps the order-50 %s coefficient exact', (id, numerator, exponentTex) => {
    const example = TAYLOR_EXAMPLES.find(preset => preset.id === id)!
    expect(example.terms[50]).toEqual({ numerator, denominator: 158456325028528675187087900672n })
    expect(taylorTermTex(example, 50)).toBe(`\\left|\\binom{${exponentTex}}{50}\\right|x^{50}`)
  })

  it('preserves the expected geometric relative error at order 50 near the endpoint', () => {
    const { center, coefficients, evaluate } = TAYLOR_EXAMPLES.find(preset => preset.id === 'geometric')!
    const x = 0.9
    const relativeError = (evaluate(x) - evaluateTaylorPolynomial(x, center, coefficients, 50)) / evaluate(x)
    expect(relativeError).toBeCloseTo(x ** 51, 14)
  })

  it('draws the two geometric branches as separate subpaths', () => {
    const example = TAYLOR_EXAMPLES.find(preset => preset.id === 'geometric')!
    const plane = createTaylorPlane(example.view)
    expect(taylorFunctionPath(example, plane).match(/M /g)).toHaveLength(2)
  })
})

describe('Taylor graphs', () => {
  it.each(TAYLOR_EXAMPLES)('$label has equal axis scales by default and through ordinary navigation', ({ view }) => {
    const zoomed = zoomView(view, 1.25, { x: 0.5, y: 1 })
    for (const window of [view, zoomed, panView(zoomed, 0.75, -0.5)]) {
      const plane = createTaylorPlane(window)
      expect(plane.mapX(1) - plane.mapX(0)).toBeCloseTo(plane.mapY(0) - plane.mapY(1), 10)
      expect(plane.xStep).toBe(plane.yStep)
    }
  })

  it.each(['x', 'y'] as const)('still supports zooming only the %s axis', axis => {
    const { view } = EXPONENTIAL_EXAMPLE
    const zoomed = zoomView(view, 1.25, { x: 0, y: 0 }, axis)
    const xFactor = (zoomed.xMax - zoomed.xMin) / (view.xMax - view.xMin)
    const yFactor = (zoomed.yMax - zoomed.yMin) / (view.yMax - view.yMin)
    expect([xFactor, yFactor]).toEqual(axis === 'x' ? [1.25, 1] : [1, 1.25])
  })

  it.each([
    ['exponential', 'e^x', 0, 1],
    ['shifted-exponential', 'e^x', 1, Math.E],
    ['sine', '\\sin x', Math.PI / 2, 1],
    ['cosine', '\\cos x', Math.PI, -1],
    ['geometric', '\\frac{1}{1-x}', 0.5, 2],
    ['geometric', '\\frac{1}{1-x}', 1.5, -2],
    ['logarithmic', '\\ln(1+x)', 1, Math.LN2],
    ['arctangent', '\\arctan x', 1, Math.PI / 4],
    ['binomial-square-root', '\\sqrt{1+x}', 3, 2],
    ['binomial-reciprocal-root', '\\frac{1}{\\sqrt{1+x}}', 3, 0.5],
    ['polynomial', '1+x+x^2', 0.69, 2.1661],
    ['polynomial', '1+x+x^2', -0.5, 0.75],
  ] as const)('plots %s, %s, at x = %s, y = %s', (id, equation, x, y) => {
    const example = TAYLOR_EXAMPLES.find(example => example.id === id)!
    const plane = createTaylorPlane({ xMin: x - 0.5, xMax: x + 0.5, yMin: y - 2, yMax: y + 2 })
    expect(example.functionTex).toBe(equation)
    expect(example.evaluate(x)).toBeCloseTo(y, 12)
    const coordinate = ' ' + plane.mapX(x).toFixed(2) + ' ' + plane.mapY(y).toFixed(2)
    expect(taylorFunctionPath(example, plane)).toContain(coordinate)
    if (example.terminates) {
      expect(evaluateTaylorPolynomial(x, example.center, example.coefficients, 2)).toBeCloseTo(y, 12)
    }
  })

  it('starts the square-root curve at the included domain endpoint', () => {
    const example = TAYLOR_EXAMPLES.find(example => example.id === 'binomial-square-root')!
    const plane = createTaylorPlane(example.view)
    const endpoint = 'M ' + plane.mapX(-1).toFixed(2) + ' ' + plane.mapY(0).toFixed(2)
    expect(taylorFunctionPath(example, plane).startsWith(endpoint)).toBe(true)
  })
})

describe('Taylor teaching edge cases', () => {
  it.each([
    ['exponential', '(-\\infty,\\infty)', [true, true, true, true]],
    ['shifted-exponential', '(-\\infty,\\infty)', [true, true, true, true]],
    ['sine', '(-\\infty,\\infty)', [true, true, true, true]],
    ['cosine', '(-\\infty,\\infty)', [true, true, true, true]],
    ['geometric', '(-1,1)', [false, false, false, false]],
    ['logarithmic', '(-1,1]', [false, false, true, false]],
    ['arctangent', '[-1,1]', [false, true, true, false]],
    ['binomial-square-root', '[-1,1]', [false, true, true, false]],
    ['binomial-reciprocal-root', '(-1,1]', [false, false, true, false]],
    ['polynomial', '(-\\infty,\\infty)', [true, true, true, true]],
  ] as const)('shows the convergence interval and classifies endpoints for %s', (id, tex, expected) => {
    const { center, convergence } = TAYLOR_EXAMPLES.find(example => example.id === id)!
    expect(convergence.tex).toBe(tex)
    expect(convergence.contains(center)).toBe(true)
    expect([-1.2, -1, 1, 1.2].map(convergence.contains)).toEqual(expected)
  })

  it('leaves the cosine approximation unchanged when the order increases to one', () => {
    const { center, coefficients } = TAYLOR_EXAMPLES.find(example => example.id === 'cosine')!
    for (const x of [-1, 0, 1]) {
      expect(evaluateTaylorPolynomial(x, center, coefficients, 1)).toBe(
        evaluateTaylorPolynomial(x, center, coefficients, 0),
      )
    }
  })

  it.each([
    [-1.2, 'diverges'], [-1, 'left-endpoint'], [-0.99, 'converges'], [0, 'center'],
    [0.99, 'converges'], [1, 'right-endpoint'], [1.2, 'diverges'],
  ] as const)('classifies the geometric series at x = %s as %s', (x, behavior) => {
    expect(geometricSeriesBehavior(x)).toBe(behavior)
  })

  it.each([0.5, 1.2])('scales geometric approximation error by |x| at x = %s', x => {
    const { center, coefficients, evaluate } = TAYLOR_EXAMPLES.find(example => example.id === 'geometric')!
    const error = (order: number) => Math.abs(evaluate(x) - evaluateTaylorPolynomial(x, center, coefficients, order))
    expect(error(2)).toBeCloseTo(error(1) * Math.abs(x), 12)
  })

  it.each([
    ['geometric', 1, false], ['geometric', 1.2, true], ['logarithmic', -1, false],
    ['binomial-square-root', -1, true], ['binomial-reciprocal-root', -1, false],
  ] as const)('checks the %s function domain at x = %s', (id, x, defined) => {
    const example = TAYLOR_EXAMPLES.find(preset => preset.id === id)
    expect(example?.domain?.contains(x)).toBe(defined)
  })
})
