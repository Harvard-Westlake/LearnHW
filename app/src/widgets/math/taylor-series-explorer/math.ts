// Every derivative of e^x equals 1 at the origin, so its coefficient is 1/n!.
const exponentialCoefficients = [1]
let factorial = 1
for (let order = 1; order <= 12; order += 1) {
  factorial *= order
  exponentialCoefficients.push(1 / factorial)
}

export const EXPONENTIAL_EXAMPLE = {
  center: 0,
  initialProbe: 1,
  evaluate: Math.exp,
  coefficients: Object.freeze(exponentialCoefficients),
} as const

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
