import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { customTaylorMaxOrder, parseCustomFunction } from './custom-function'
import {
  createCustomTaylorExample, createTaylorPlane, evaluateTaylorPolynomial, taylorAbsoluteError,
  taylorFunctionPath, taylorTermIsRounded, taylorTermTex,
} from './math'

describe('custom function expressions', () => {
  it.each([
    ['-x^2 + (-x)^2', 3, 0],
    ['2x + 2(x + 1) + (x - 1)(x + 1)', 3, 22],
    ['2/3x', 3, 2],
    ['x^-2 + x^(+2)', 2, 4.25],
    ['x^(-2)', 2, 0.25],
    ['.5x + e + pi', 2, 1 + Math.E + Math.PI],
    ['1e-3x + 2e', 3, 0.003 + 2 * Math.E],
  ] as const)('evaluates %s at %s', (source, x, expected) => {
    expect(parseCustomFunction(source).evaluate(x)).toBeCloseTo(expected, 14)
  })

  it('renders the parsed grouping, operators, and elementary functions in KaTeX', () => {
    const { functionTex } = parseCustomFunction('2x + sin(pi*x) - sqrt(1/(1-x))')
    expect(functionTex).toBe('2 \\cdot x+\\sin\\left(\\pi \\cdot x\\right)-\\sqrt{\\frac{1}{1-x}}')
    expect(() => katex.renderToString(functionTex, { strict: 'error' })).not.toThrow()
    expect(parseCustomFunction('(-x)^2').functionTex).toBe('\\left(-x\\right)^{2}')
    expect(parseCustomFunction('2 - -x').functionTex).toBe('2-\\left(-x\\right)')
  })

  it.each([
    '', 'x+', 'sin x', 'sin(', '(x+1', '1.2.3', 'x)', 'x^1.5', 'x^x', 'x^2^3',
    'log(x)', 'abs(x)', 'x = 2', 'Math.sin(x)', 'x;alert(1)', '1e999', '1e-999', 'x'.repeat(257),
  ])('rejects unsupported or incomplete input %j', source => {
    expect(() => parseCustomFunction(source)).toThrow(SyntaxError)
  })

  it.each([['1/(1-x)', 1], ['ln(x)', 0], ['sqrt(x)', -1], ['x^-2', 0], ['(1/x)^0', 0]] as const)(
    'gives an undefined value for %s at %s',
    (source, x) => expect(parseCustomFunction(source).evaluate(x)).toBeNaN(),
  )
})

describe('custom Taylor coefficients', () => {
  it('expands a polynomial at a shifted center and preserves zero coefficients', () => {
    const coefficients = parseCustomFunction('(x-2)^2 + 3(x-2)^3').coefficientsAt(2, 5)
    expect(coefficients).toEqual([0, 0, 1, 3, 0, 0])
    expect(evaluateTaylorPolynomial(4, 2, coefficients, 3)).toBe(28)
  })

  it.each([
    ['sin(x)', [0, 1, 0, -1 / 6, 0]],
    ['cos(x)', [1, 0, -1 / 2, 0, 1 / 24]],
    ['ln(1+x)', [0, 1, -1 / 2, 1 / 3, -1 / 4]],
    ['sqrt(1+x)', [1, 1 / 2, -1 / 8, 1 / 16, -5 / 128]],
    ['(1+x)^(-2)', [1, -2, 3, -4, 5]],
    ['1/(1-x)', [1, 1, 1, 1, 1]],
  ] as const)('computes the first five coefficients of %s', (source, expected) => {
    expect(parseCustomFunction(source).coefficientsAt(0, 4)).toEqual(expected)
  })

  it('computes all thirteen exponential coefficients by default', () => {
    const coefficients = parseCustomFunction('exp(x-1)').coefficientsAt(1)
    expect(coefficients).toHaveLength(customTaylorMaxOrder + 1)
    let factorial = 1
    for (let order = 1; order < coefficients.length; order += 1) {
      factorial *= order
      expect(coefficients[order] * factorial).toBeCloseTo(1, 14)
    }
  })

  it.each([
    'exp(sin(x)) + cos(2x)',
    'ln(2 + sin(x))',
    'sqrt(3 + cos(x))',
    '1/(1 - x)^2',
  ])('agrees with direct evaluation of %s near a nonzero center', source => {
    const custom = parseCustomFunction(source)
    const center = 0.25
    const coefficients = custom.coefficientsAt(center)
    expect(coefficients[0]).toBe(custom.evaluate(center))
    expect(evaluateTaylorPolynomial(0.3, center, coefficients, customTaylorMaxOrder))
      .toBeCloseTo(custom.evaluate(0.3), 12)
  })

  it('handles order zero through the same polynomial evaluation path', () => {
    const coefficients = parseCustomFunction('1/(1-x)').coefficientsAt(0.5, 0)
    expect(coefficients).toEqual([2])
    expect(evaluateTaylorPolynomial(0.25, 0.5, coefficients, 0)).toBe(2)
  })

  it.each([
    ['ln(x)', 0, /positive argument/],
    ['sqrt(x)', 0, /positive argument/],
    ['1/(1-x)', 1, /denominator is zero/],
    ['x^-2', 0, /denominator is zero/],
    ['exp(x)', 1000, /numerical range/],
  ] as const)('reports why %s cannot expand at %s', (source, center, reason) => {
    expect(() => parseCustomFunction(source).coefficientsAt(center)).toThrow(reason)
  })

  it('rejects invalid centers and orders', () => {
    const custom = parseCustomFunction('x')
    expect(() => custom.coefficientsAt(Infinity)).toThrow(RangeError)
    for (const order of [-1, 1.5, customTaylorMaxOrder + 1]) {
      expect(() => custom.coefficientsAt(0, order)).toThrow(RangeError)
    }
  })
})

describe('custom examples in the explorer', () => {
  it('sets the window and polynomial around the supplied center', () => {
    const example = createCustomTaylorExample('sin(x+2)', -2)
    const plane = createTaylorPlane(example.view)
    expect(plane.mapX(example.center)).toBeCloseTo(plane.margin.left + plane.plotWidth / 2)
    expect(example.initialProbe).toBe(-1)
    expect(example.coefficients.slice(0, 4)).toEqual([0, 1, 0, -1 / 6])
    expect(taylorTermTex(example, 1)).toBe('\\left(x+2\\right)')
    expect(taylorTermTex(example, 3)).toBe('0.1666667\\left(x+2\\right)^{3}')
    expect(taylorTermIsRounded(example, 1)).toBe(false)
    expect(taylorTermIsRounded(example, 3)).toBe(true)
    const polynomial = evaluateTaylorPolynomial(-1, example.center, example.coefficients, 3)
    expect(taylorAbsoluteError(example, -1, 3, example.evaluate(-1), polynomial)).toBeCloseTo(Math.sin(1) - 5 / 6)
  })

  it.each([
    '1/(x-0.123)',
    '1/(x-0.123)^2',
    '(x-0.123)^(-2)',
    'sqrt((x-0.123)^2-0.000001)',
    'ln((x-0.123)^2-0.000001)',
    '1/(1-cos(x-0.123))',
  ])('breaks the SVG curve for %s between sampled points', source => {
    const example = createCustomTaylorExample(source, 0)
    const plane = createTaylorPlane({ xMin: -1, xMax: 1, yMin: -5, yMax: 5 })
    expect(example.canDrawAcross(0.12, 0.125)).toBe(false)
    expect(taylorFunctionPath(example, plane).match(/M /g)).toHaveLength(2)
  })

  it.each(['sin(x)', '1/(1+x^2)', '1/(x-x+0.001)'])('draws %s as one curve', source => {
    const example = createCustomTaylorExample(source, 0)
    expect(taylorFunctionPath(example, createTaylorPlane(example.view)).match(/M /g)).toHaveLength(1)
  })

  it('keeps a finite polynomial at a test point outside the domain', () => {
    const example = createCustomTaylorExample('sqrt(x)', 1)
    expect(example.evaluate(-1)).toBeNaN()
    expect(evaluateTaylorPolynomial(-1, example.center, example.coefficients, 2)).toBe(-0.5)
  })

  it('distinguishes numerical overflow from a domain error', () => {
    const example = createCustomTaylorExample('sin(exp(x))', 0)
    expect(example.evaluate(1000)).toBe(Infinity)
    expect(example.evaluate(1)).toBe(Math.sin(Math.E))
  })

  it('creates finite plot coordinates for a very large center and function value', () => {
    const example = createCustomTaylorExample('x', Number.MAX_VALUE)
    const plane = createTaylorPlane(example.view)
    expect(plane.xTicks.every(Number.isFinite)).toBe(true)
    expect(plane.yTicks.every(Number.isFinite)).toBe(true)
    expect(Number.isFinite(plane.mapX(example.center))).toBe(true)
    expect(Number.isFinite(plane.mapY(example.coefficients[0]))).toBe(true)
  })
})
