import { createRandom } from '../../lib/random.ts'

export type Op = '+' | '−' | '×' | '÷'

export interface Expression {
  a: number
  op: Op
  b: number
  value: number
}

export interface Round {
  left: Expression
  right: Expression
  equal: boolean
}

/** Operators introduced per block: addition only, then subtraction, etc. */
const OPS_PER_BLOCK: Op[][] = [['+'], ['+', '−'], ['+', '−', '×'], ['+', '−', '×', '÷']]
export const BLOCK_SIZE = 5
export const ROUND_COUNT = OPS_PER_BLOCK.length * BLOCK_SIZE

function evaluate(a: number, op: Op, b: number): number {
  switch (op) {
    case '+': return a + b
    case '−': return a - b
    case '×': return a * b
    case '÷': return a / b
  }
}

function makeExpression(rand: ReturnType<typeof createRandom>, ops: Op[]): Expression {
  const op = rand.pick(ops)
  let a: number, b: number
  if (op === '÷') {
    b = rand.int(2, 9)
    const quotient = rand.int(1, 12)
    a = b * quotient
  } else if (op === '×') {
    a = rand.int(2, 12)
    b = rand.int(2, 12)
  } else if (op === '−') {
    a = rand.int(2, 20)
    b = rand.int(1, a)
  } else {
    a = rand.int(1, 20)
    b = rand.int(1, 20)
  }
  return { a, op, b, value: evaluate(a, op, b) }
}

function makeUnequalPair(rand: ReturnType<typeof createRandom>, ops: Op[]): [Expression, Expression] {
  const left = makeExpression(rand, ops)
  let right: Expression
  do {
    right = makeExpression(rand, ops)
  } while (right.value === left.value)
  return [left, right]
}

/** The same expression, or the same one with the operands swapped for + and ×. */
function sameExpression(x: Expression, y: Expression): boolean {
  if (x.op !== y.op) return false
  if (x.a === y.a && x.b === y.b) return true
  return (x.op === '+' || x.op === '×') && x.a === y.b && x.b === y.a
}

// Every block allows +, so this pair is always a valid fallback.
const FALLBACK_EQUAL: [Expression, Expression] = [
  { a: 3, op: '+', b: 4, value: 7 },
  { a: 5, op: '+', b: 2, value: 7 },
]

function makeEqualPair(rand: ReturnType<typeof createRandom>, ops: Op[]): [Expression, Expression] {
  for (let tries = 0; tries < 200; tries++) {
    const left = makeExpression(rand, ops)
    for (let attempts = 0; attempts < 50; attempts++) {
      const right = makeExpression(rand, ops)
      if (right.value === left.value && !sameExpression(left, right)) return [left, right]
    }
  }
  return FALLBACK_EQUAL
}

export function createRounds(seed: string): Round[] {
  const rand = createRandom(seed)
  const rounds: Round[] = []
  // Two blocks get 2 equal pairs and two get 3, in a random order, so exactly half the rounds are equal.
  const equalCounts = rand.shuffle(OPS_PER_BLOCK.map((_, i) => (i % 2 === 0 ? 2 : 3)))
  for (const [block, ops] of OPS_PER_BLOCK.entries()) {
    const equalCount = equalCounts[block]
    const kinds = rand.shuffle(Array.from({ length: BLOCK_SIZE }, (_, i) => i < equalCount))
    for (const isEqual of kinds) {
      const [left, right] = isEqual ? makeEqualPair(rand, ops) : makeUnequalPair(rand, ops)
      rounds.push({ left, right, equal: left.value === right.value })
    }
  }
  return rounds
}

export function formatExpression(expr: Expression): string {
  return `${expr.a} ${expr.op} ${expr.b}`
}

export interface Answer {
  correct: boolean
  ms: number
}

export interface Summary {
  correct: number
  wrong: number
  averageMs: number
}

export function summarize(answers: Answer[]): Summary {
  const correct = answers.filter((a) => a.correct).length
  const totalMs = answers.reduce((sum, a) => sum + a.ms, 0)
  return {
    correct,
    wrong: answers.length - correct,
    averageMs: answers.length ? Math.round(totalMs / answers.length) : 0,
  }
}
