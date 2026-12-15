import type { Expression } from './custom-expression'

type Bounds = readonly [min: number, max: number]

function finiteBounds(min: number, max: number): Bounds | undefined {
  if (Number.isFinite(min) && Number.isFinite(max)) return [min, max]
}

function product([a, b]: Bounds, [c, d]: Bounds): Bounds | undefined {
  const endpoints = [a * c, a * d, b * c, b * d]
  return finiteBounds(Math.min(...endpoints), Math.max(...endpoints))
}

function containsZero([min, max]: Bounds): boolean {
  return min <= 0 && max >= 0
}

function power(bounds: Bounds, exponent: number): Bounds | undefined {
  if (exponent < 0 && containsZero(bounds)) return
  const left = bounds[0] ** exponent
  const right = bounds[1] ** exponent
  const crossesMinimum = exponent > 0 && exponent % 2 === 0 && containsZero(bounds)
  return finiteBounds(crossesMinimum ? 0 : Math.min(left, right), Math.max(left, right))
}

function trigBounds([min, max]: Bounds, name: 'sin' | 'cos'): Bounds {
  const fn = name === 'sin' ? Math.sin : Math.cos
  const left = fn(min)
  if (min === max) return [left, left]

  const period = 2 * Math.PI
  if (max - min >= period || Math.max(Math.abs(min), Math.abs(max)) >= Number.MAX_SAFE_INTEGER) return [-1, 1]
  const peak = name === 'sin' ? Math.PI / 2 : 0
  const includes = (phase: number) => Math.ceil((min - phase) / period) <= Math.floor((max - phase) / period)
  const right = fn(max)
  return [includes(peak - Math.PI) ? -1 : Math.min(left, right), includes(peak) ? 1 : Math.max(left, right)]
}

/** Enclose the values over an interval. Decline intervals that might cross a domain boundary. */
export function expressionBounds(expression: Expression, x: Bounds): Bounds | undefined {
  switch (expression.kind) {
    case 'number': return [expression.value, expression.value]
    case 'variable': return x
    case 'group': return expressionBounds(expression.operand, x)
    case 'negative': {
      const bounds = expressionBounds(expression.operand, x)
      if (bounds) return [-bounds[1], -bounds[0]]
      return
    }
    case 'power': {
      const bounds = expressionBounds(expression.base, x)
      return bounds && power(bounds, expression.exponent)
    }
    case 'call': {
      const bounds = expressionBounds(expression.argument, x)
      if (!bounds) return
      const [min, max] = bounds
      if (expression.name === 'sin' || expression.name === 'cos') return trigBounds(bounds, expression.name)
      if (expression.name === 'exp') return finiteBounds(Math.exp(min), Math.exp(max))
      if (expression.name === 'ln') return min > 0 ? finiteBounds(Math.log(min), Math.log(max)) : undefined
      return min >= 0 ? finiteBounds(Math.sqrt(min), Math.sqrt(max)) : undefined
    }
    case 'binary': {
      const left = expressionBounds(expression.left, x)
      const right = expressionBounds(expression.right, x)
      if (!left || !right) return
      switch (expression.operator) {
        case '+': return finiteBounds(left[0] + right[0], left[1] + right[1])
        case '-': return finiteBounds(left[0] - right[1], left[1] - right[0])
        case '*': return product(left, right)
        case '/': {
          if (containsZero(right)) return
          const endpoints = [left[0] / right[0], left[0] / right[1], left[1] / right[0], left[1] / right[1]]
          return finiteBounds(Math.min(...endpoints), Math.max(...endpoints))
        }
      }
    }
  }
}
