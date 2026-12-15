const functions = {
  sin: Math.sin,
  cos: Math.cos,
  exp: Math.exp,
  ln: (value: number) => value > 0 ? Math.log(value) : NaN,
  sqrt: Math.sqrt,
}

const constants = {
  e: { value: Math.E, tex: 'e' },
  pi: { value: Math.PI, tex: '\\pi' },
}

type FunctionName = keyof typeof functions
type BinaryOperator = '+' | '-' | '*' | '/'

export type Expression =
  | { kind: 'number'; value: number; tex: string }
  | { kind: 'variable' }
  | { kind: 'group' | 'negative'; operand: Expression }
  | { kind: 'binary'; operator: BinaryOperator; left: Expression; right: Expression }
  | { kind: 'power'; base: Expression; exponent: number }
  | { kind: 'call'; name: FunctionName; argument: Expression }

const identifier = /^[A-Za-z]+$/
const numberStart = /^(?:\d|\.\d)/
const maxExpressionLength = 256

function isFunction(name: string): name is FunctionName {
  return Object.hasOwn(functions, name)
}

function isConstant(name: string): name is keyof typeof constants {
  return Object.hasOwn(constants, name)
}

export function parseExpression(source: string): Expression {
  if (source.length > maxExpressionLength) {
    throw new SyntaxError('Use at most ' + maxExpressionLength + ' characters for the function.')
  }

  const tokens = source.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z]+|\S/g) ?? []
  let position = 0

  function consume(token: string): boolean {
    if (tokens[position] !== token) return false
    position += 1
    return true
  }

  function expectClose() {
    if (!consume(')')) throw new SyntaxError('Expected a closing parenthesis.')
  }

  function parseAtom(): Expression {
    if (consume('(')) {
      const operand = parseSum()
      expectClose()
      return { kind: 'group', operand }
    }

    const token = tokens[position++]
    if (token === undefined) throw new SyntaxError('Expected a number, x, or a function.')
    if (numberStart.test(token)) {
      const [mantissa, exponent] = token.split(/[eE]/)
      const value = Number(token)
      if (!Number.isFinite(value) || (value === 0 && Number(mantissa) !== 0)) {
        throw new SyntaxError('Use a number within the numerical range.')
      }
      const tex = exponent === undefined ? mantissa : parenthesize(mantissa + '\\times 10^{' + exponent + '}')
      return { kind: 'number', value, tex }
    }
    if (token === 'x') return { kind: 'variable' }
    if (isConstant(token)) return { kind: 'number', ...constants[token] }
    if (isFunction(token)) {
      if (!consume('(')) throw new SyntaxError('Use parentheses for function arguments.')
      const argument = parseSum()
      expectClose()
      return { kind: 'call', name: token, argument }
    }
    if (identifier.test(token)) {
      throw new SyntaxError('Use x, e, pi, or one of sin, cos, exp, ln, and sqrt.')
    }
    throw new SyntaxError('Expected a number, x, or a function.')
  }

  function parseExponent(): number {
    const grouped = consume('(')
    const negative = consume('-')
    if (!negative) consume('+')
    const token = tokens[position++]
    const magnitude = Number(token)
    if (token === undefined || !/^\d+$/.test(token) || !Number.isSafeInteger(magnitude)) {
      throw new SyntaxError('Use a signed integer exponent, such as x^2 or x^(-2).')
    }
    if (grouped) expectClose()
    return negative ? -magnitude : magnitude
  }

  function parseSigned(): Expression {
    if (consume('+')) return parseSigned()
    if (consume('-')) return { kind: 'negative', operand: parseSigned() }
    const base = parseAtom()
    return consume('^') ? { kind: 'power', base, exponent: parseExponent() } : base
  }

  function parseProduct(): Expression {
    let left = parseSigned()
    for (;;) {
      const next = tokens[position]
      if (next === undefined) return left
      if (next === '*' || next === '/') {
        position += 1
        left = { kind: 'binary', operator: next, left, right: parseSigned() }
      } else if (next === '(' || identifier.test(next)) {
        // Juxtaposition has the same precedence as explicit multiplication.
        left = { kind: 'binary', operator: '*', left, right: parseSigned() }
      } else {
        return left
      }
    }
  }

  function parseSum(): Expression {
    let left = parseProduct()
    for (;;) {
      const operator = tokens[position]
      if (operator !== '+' && operator !== '-') return left
      position += 1
      left = { kind: 'binary', operator, left, right: parseProduct() }
    }
  }

  const expression = parseSum()
  if (position !== tokens.length) {
    throw new SyntaxError('Unexpected input. Use arithmetic, parentheses, and integer powers.')
  }
  return expression
}

export function evaluateExpression(expression: Expression, x: number): number {
  switch (expression.kind) {
    case 'number': return expression.value
    case 'variable': return x
    case 'group': return evaluateExpression(expression.operand, x)
    case 'negative': return -evaluateExpression(expression.operand, x)
    case 'call': {
      const argument = evaluateExpression(expression.argument, x)
      return Number.isFinite(argument) ? functions[expression.name](argument) : argument
    }
    case 'power': {
      const base = evaluateExpression(expression.base, x)
      if (!Number.isFinite(base)) return base
      if (base === 0 && expression.exponent < 0) return NaN
      return base ** expression.exponent
    }
    case 'binary': {
      const left = evaluateExpression(expression.left, x)
      const right = evaluateExpression(expression.right, x)
      if (Number.isNaN(left) || Number.isNaN(right)) return NaN
      if (!Number.isFinite(left) || !Number.isFinite(right)) return Infinity
      switch (expression.operator) {
        case '+': return left + right
        case '-': return left - right
        case '*': return left * right
        case '/': return right === 0 ? NaN : left / right
      }
    }
  }
}

function insideDelimiters(expression: Expression): string {
  return expressionTex(expression.kind === 'group' ? expression.operand : expression)
}

function parenthesize(tex: string): string {
  return '\\left(' + tex + '\\right)'
}

function signedOperandTex(operand: Expression): string {
  const tex = expressionTex(operand)
  return operand.kind === 'negative' ? parenthesize(tex) : tex
}

export function expressionTex(expression: Expression): string {
  switch (expression.kind) {
    case 'number': return expression.tex
    case 'variable': return 'x'
    case 'group': return parenthesize(expressionTex(expression.operand))
    case 'negative': return '-' + signedOperandTex(expression.operand)
    case 'power': return expressionTex(expression.base) + '^{' + expression.exponent + '}'
    case 'call': {
      const argument = expressionTex(expression.argument)
      return expression.name === 'sqrt'
        ? '\\sqrt{' + argument + '}'
        : '\\' + expression.name + '\\left(' + argument + '\\right)'
    }
    case 'binary': {
      if (expression.operator === '/') {
        return '\\frac{' + insideDelimiters(expression.left) + '}{' + insideDelimiters(expression.right) + '}'
      }
      const operator = expression.operator === '*' ? ' \\cdot ' : expression.operator
      return expressionTex(expression.left) + operator + signedOperandTex(expression.right)
    }
  }
}
