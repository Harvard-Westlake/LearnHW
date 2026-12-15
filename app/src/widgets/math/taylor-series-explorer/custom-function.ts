import { evaluateExpression, expressionTex, parseExpression, type Expression } from './custom-expression'
import { expressionBounds } from './custom-domain'

export const customTaylorMaxOrder = 12

function constantSeries(value: number, length: number): number[] {
  const coefficients = Array<number>(length).fill(0)
  coefficients[0] = value
  return coefficients
}

function finiteSeries(coefficients: number[]): number[] {
  if (!coefficients.every(Number.isFinite)) {
    throw new RangeError('Taylor coefficients exceeded the numerical range at this center and order.')
  }
  return coefficients
}

function multiplySeries(left: number[], right: number[]): number[] {
  return finiteSeries(left.map((_, order) => {
    let coefficient = 0
    for (let power = 0; power <= order; power += 1) {
      coefficient += left[power] * right[order - power]
    }
    return coefficient
  }))
}

function divideSeries(numerator: number[], denominator: number[]): number[] {
  if (denominator[0] === 0) throw new RangeError('A denominator is zero at the center.')

  // Solve denominator · result = numerator one coefficient at a time.
  const result: number[] = []
  for (let order = 0; order < numerator.length; order += 1) {
    let coefficient = numerator[order]
    for (let power = 1; power <= order; power += 1) {
      coefficient -= denominator[power] * result[order - power]
    }
    result.push(coefficient / denominator[0])
  }
  return finiteSeries(result)
}

function powerSeries(base: number[], exponent: number): number[] {
  const one = constantSeries(1, base.length)
  // Invert before multiplying so a negative power avoids forming a large denominator.
  let factor = exponent < 0 ? divideSeries(one, base) : base
  let remaining = Math.abs(exponent)
  let result = one

  while (remaining > 0) {
    if (remaining % 2 === 1) result = multiplySeries(result, factor)
    remaining = Math.floor(remaining / 2)
    if (remaining > 0) factor = multiplySeries(factor, factor)
  }
  return result
}

/** Use the chain rule to find the coefficient of t^order in f(argument(t)). */
function composedCoefficient(argument: number[], outerDerivative: number[], order: number): number {
  let coefficient = 0
  for (let power = 1; power <= order; power += 1) {
    coefficient += (power / order) * argument[power] * outerDerivative[order - power]
  }
  return coefficient
}

function expandExponential(argument: number[]): number[] {
  const result = [Math.exp(argument[0])]
  for (let order = 1; order < argument.length; order += 1) {
    result.push(composedCoefficient(argument, result, order))
  }
  return finiteSeries(result)
}

function expandTrig(argument: number[], name: 'sin' | 'cos'): number[] {
  const sine = [Math.sin(argument[0])]
  const cosine = [Math.cos(argument[0])]
  for (let order = 1; order < argument.length; order += 1) {
    sine.push(composedCoefficient(argument, cosine, order))
    cosine.push(-composedCoefficient(argument, sine, order))
  }
  return finiteSeries(name === 'sin' ? sine : cosine)
}

function expandLogarithm(argument: number[]): number[] {
  if (argument[0] <= 0) throw new RangeError('ln requires a positive argument at the center.')

  // Solve argument · (ln(argument))' = argument' and integrate coefficient by coefficient.
  const result = [Math.log(argument[0])]
  for (let order = 1; order < argument.length; order += 1) {
    let coefficient = argument[order]
    for (let power = 1; power < order; power += 1) {
      coefficient -= ((order - power) / order) * argument[power] * result[order - power]
    }
    result.push(coefficient / argument[0])
  }
  return finiteSeries(result)
}

function expandSquareRoot(argument: number[]): number[] {
  if (argument[0] <= 0) throw new RangeError('The square root expansion requires a positive argument at the center.')

  // Solve result · result = argument, using the positive root as the constant coefficient.
  const result = [Math.sqrt(argument[0])]
  for (let order = 1; order < argument.length; order += 1) {
    let coefficient = argument[order]
    for (let power = 1; power < order; power += 1) {
      coefficient -= result[power] * result[order - power]
    }
    result.push(coefficient / (2 * result[0]))
  }
  return finiteSeries(result)
}

const expandCall = {
  exp: expandExponential,
  sin: (argument: number[]) => expandTrig(argument, 'sin'),
  cos: (argument: number[]) => expandTrig(argument, 'cos'),
  ln: expandLogarithm,
  sqrt: expandSquareRoot,
}

function expandExpression(expression: Expression, variable: number[]): number[] {
  switch (expression.kind) {
    case 'number': return constantSeries(expression.value, variable.length)
    case 'variable': return variable
    case 'group': return expandExpression(expression.operand, variable)
    case 'negative': return expandExpression(expression.operand, variable).map(value => -value)
    case 'power': return powerSeries(expandExpression(expression.base, variable), expression.exponent)
    case 'call': return expandCall[expression.name](expandExpression(expression.argument, variable))
    case 'binary': {
      const left = expandExpression(expression.left, variable)
      const right = expandExpression(expression.right, variable)
      switch (expression.operator) {
        case '+': return finiteSeries(left.map((value, order) => value + right[order]))
        case '-': return finiteSeries(left.map((value, order) => value - right[order]))
        case '*': return multiplySeries(left, right)
        case '/': return divideSeries(left, right)
      }
    }
  }
}

/** Parse once so evaluation, display, and expansion use the same expression. */
export function parseCustomFunction(source: string) {
  const expression = parseExpression(source)

  return {
    functionTex: expressionTex(expression),
    evaluate(x: number): number {
      return Number.isFinite(x) ? evaluateExpression(expression, x) : NaN
    },
    canDrawAcross(left: number, right: number): boolean {
      return expressionBounds(expression, [left, right]) !== undefined
    },
    coefficientsAt(center: number, order = customTaylorMaxOrder): readonly number[] {
      if (!Number.isFinite(center)) throw new RangeError('Enter a finite number for the center.')
      if (!Number.isInteger(order) || order < 0 || order > customTaylorMaxOrder) {
        throw new RangeError('Taylor order must be an integer from 0 to ' + customTaylorMaxOrder + '.')
      }

      // x = center + t, so each slot in the expansion is the coefficient of its power of t.
      const variable = constantSeries(center, order + 1)
      if (order > 0) variable[1] = 1
      return expandExpression(expression, variable).map(value => value === 0 ? 0 : value)
    },
  }
}
