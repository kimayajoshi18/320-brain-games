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

/** Smallest and largest whole number, both included. */
export type Span = readonly [min: number, max: number]

/**
 * Everything that sets how hard the rounds are. The generator works from this alone, so a new
 * level is a new entry in DIFFICULTIES, not new code.
 */
export interface Difficulty {
  /** The operators each block of rounds uses, in order; later blocks usually add harder ones. */
  blocks: readonly (readonly Op[])[]
  roundsPerBlock: number
  /**
   * The numbers each operator uses. For + and × the two spans are the operands. For − they are
   * the operands too, and the second is never more than the first, so no answer is negative. For ÷
   * they are the divisor and the answer, so every division comes out whole.
   */
  numbers: Readonly<Record<Op, readonly [Span, Span]>>
}

export const DIFFICULTIES = {
  easy: {
    blocks: [['+'], ['+', '−'], ['+', '−'], ['+', '−', '×']],
    roundsPerBlock: 5,
    numbers: {
      '+': [[1, 10], [1, 10]],
      '−': [[2, 10], [1, 10]],
      '×': [[2, 5], [2, 5]],
      '÷': [[2, 5], [1, 5]],
    },
  },
  // The game as it was first designed.
  standard: {
    blocks: [['+'], ['+', '−'], ['+', '−', '×'], ['+', '−', '×', '÷']],
    roundsPerBlock: 5,
    numbers: {
      '+': [[1, 20], [1, 20]],
      '−': [[2, 20], [1, 20]],
      '×': [[2, 12], [2, 12]],
      '÷': [[2, 9], [1, 12]],
    },
  },
  hard: {
    blocks: [['+', '−'], ['+', '−', '×'], ['×', '÷'], ['+', '−', '×', '÷']],
    roundsPerBlock: 5,
    numbers: {
      '+': [[10, 50], [10, 50]],
      '−': [[20, 60], [5, 60]],
      '×': [[3, 15], [3, 15]],
      '÷': [[3, 12], [2, 15]],
    },
  },
} as const satisfies Record<string, Difficulty>

export type Level = keyof typeof DIFFICULTIES

/** The level the game uses. */
export const DEFAULT_DIFFICULTY: Difficulty = DIFFICULTIES.standard

export function roundCount(difficulty: Difficulty = DEFAULT_DIFFICULTY): number {
  return difficulty.blocks.length * difficulty.roundsPerBlock
}

export const BLOCK_SIZE = DEFAULT_DIFFICULTY.roundsPerBlock
export const ROUND_COUNT = roundCount()

function evaluate(a: number, op: Op, b: number): number {
  switch (op) {
    case '+': return a + b
    case '−': return a - b
    case '×': return a * b
    case '÷': return a / b
  }
}

function range([min, max]: Span): number[] {
  return Array.from({ length: Math.max(0, max - min + 1) }, (_, i) => min + i)
}

/** Every expression `op` can make with the difficulty's numbers. */
export function expressionsFor(op: Op, difficulty: Difficulty = DEFAULT_DIFFICULTY): Expression[] {
  const [first, second] = difficulty.numbers[op]
  const pairs: [number, number][] =
    op === '÷'
      ? range(first).flatMap((divisor) => range(second).map((answer): [number, number] => [divisor * answer, divisor]))
      : range(first).flatMap((a) =>
          range(second)
            .filter((b) => op !== '−' || b <= a)
            .map((b): [number, number] => [a, b]),
        )
  return pairs.map(([a, b]) => ({ a, op, b, value: evaluate(a, op, b) }))
}

/** The same expression, or the same one with the operands swapped for + and ×. */
export function sameExpression(x: Expression, y: Expression): boolean {
  if (x.op !== y.op) return false
  if (x.a === y.a && x.b === y.b) return true
  return (x.op === '+' || x.op === '×') && x.a === y.b && x.b === y.a
}

type Random = ReturnType<typeof createRandom>

/** Picks an operator at random, then one of its expressions, so each operator comes up equally often. */
function pickByOp(rand: Random, choices: Expression[]): Expression {
  const ops = [...new Set(choices.map((e) => e.op))]
  const op = rand.pick(ops)
  return rand.pick(choices.filter((e) => e.op === op))
}

/** The expressions one block can use, and for each, the different expressions with the same value. */
function blockPool(ops: readonly Op[], difficulty: Difficulty) {
  const all = ops.flatMap((op) => expressionsFor(op, difficulty))
  const byValue = new Map<number, Expression[]>()
  for (const e of all) byValue.set(e.value, [...(byValue.get(e.value) ?? []), e])
  const partners = (e: Expression) => (byValue.get(e.value) ?? []).filter((other) => !sameExpression(e, other))
  return { all, partners, withPartner: all.filter((e) => partners(e).length > 0) }
}

/**
 * How many equal rounds each block gets: half of all rounds are equal, spread as evenly as the
 * blocks allow, with the extra ones going to blocks picked at random.
 */
function equalCounts(rand: Random, blocks: number, perBlock: number): number[] {
  const equal = Math.floor((blocks * perBlock) / 2)
  const base = Math.floor(equal / blocks)
  const extra = new Set(rand.shuffle(range([0, blocks - 1])).slice(0, equal - base * blocks))
  return range([0, blocks - 1]).map((block) => base + (extra.has(block) ? 1 : 0))
}

export function createRounds(seed: string, difficulty: Difficulty = DEFAULT_DIFFICULTY): Round[] {
  const rand = createRandom(seed)
  const counts = equalCounts(rand, difficulty.blocks.length, difficulty.roundsPerBlock)
  const rounds: Round[] = []

  for (const [block, ops] of difficulty.blocks.entries()) {
    const pool = blockPool(ops, difficulty)
    if (pool.withPartner.length === 0) {
      throw new Error(`Block ${block + 1} (${ops.join(' ')}) has no two different expressions with the same value`)
    }
    if (new Set(pool.all.map((e) => e.value)).size < 2) {
      throw new Error(`Block ${block + 1} (${ops.join(' ')}) has no two expressions with different values`)
    }
    const kinds = rand.shuffle(range([1, difficulty.roundsPerBlock]).map((i) => i <= counts[block]))
    for (const isEqual of kinds) {
      if (isEqual) {
        const left = pickByOp(rand, pool.withPartner)
        rounds.push({ left, right: pickByOp(rand, pool.partners(left)), equal: true })
      } else {
        const left = pickByOp(rand, pool.all)
        const right = pickByOp(rand, pool.all.filter((e) => e.value !== left.value))
        rounds.push({ left, right, equal: false })
      }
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
