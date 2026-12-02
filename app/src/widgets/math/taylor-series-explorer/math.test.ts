import { describe, expect, it } from 'vitest'
import { evaluateTaylorPolynomial, EXPONENTIAL_EXAMPLE } from './math'

describe('exponential Taylor example', () => {
  const { center, coefficients, evaluate, initialProbe } = EXPONENTIAL_EXAMPLE

  it('has coefficients 1/n! through order 12', () => {
    expect(coefficients).toEqual([
      1, 1, 1 / 2, 1 / 6, 1 / 24, 1 / 120, 1 / 720, 1 / 5040,
      1 / 40320, 1 / 362880, 1 / 3628800, 1 / 39916800, 1 / 479001600,
    ])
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
