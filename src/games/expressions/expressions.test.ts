// Testing the Expression Equality round generator
import { describe, expect, it } from 'vitest'
import {
  createRounds,
  DIFFICULTIES,
  expressionsFor,
  ROUND_COUNT,
  roundCount,
  sameExpression,
  type Difficulty,
  type Expression,
  type Level,
} from './expressions.ts'

const seeds = Array.from({ length: 200 }, (_, i) => `seed-${i}`)
const levels = Object.keys(DIFFICULTIES) as Level[]

/** Whether `e` is one of the expressions its operator can make at this difficulty. */
const allowed = (e: Expression, difficulty: Difficulty) =>
  expressionsFor(e.op, difficulty).some((x) => x.a === e.a && x.b === e.b)

describe.each(levels)('createRounds (%s)', (level) => {
  const difficulty: Difficulty = DIFFICULTIES[level]

  it('makes one round per slot, and exactly half of them equal', () => {
    for (const seed of seeds) {
      const rounds = createRounds(seed, difficulty)
      expect(rounds).toHaveLength(roundCount(difficulty))
      expect(rounds.filter((r) => r.equal)).toHaveLength(Math.floor(roundCount(difficulty) / 2))
    }
  })

  it('marks a round equal exactly when both sides have the same value', () => {
    for (const seed of seeds) {
      for (const { left, right, equal } of createRounds(seed, difficulty)) {
        expect(equal).toBe(left.value === right.value)
      }
    }
  })

  it('never puts the same expression on both sides, even with the operands swapped', () => {
    for (const seed of seeds) {
      for (const { left, right } of createRounds(seed, difficulty)) expect(sameExpression(left, right)).toBe(false)
    }
  })

  it("only uses each block's operators and numbers, and every answer is a whole number from 0 up", () => {
    for (const seed of seeds) {
      createRounds(seed, difficulty).forEach(({ left, right }, i) => {
        const ops = difficulty.blocks[Math.floor(i / difficulty.roundsPerBlock)]
        for (const e of [left, right]) {
          expect(ops).toContain(e.op)
          expect(allowed(e, difficulty)).toBe(true)
          expect(Number.isInteger(e.value) && e.value >= 0).toBe(true)
        }
      })
    }
  })

  it('builds the same rounds from the same seed', () => {
    expect(createRounds('daily', difficulty)).toEqual(createRounds('daily', difficulty))
  })
})

describe('createRounds', () => {
  it('uses the standard level, 20 rounds, by default', () => {
    expect(ROUND_COUNT).toBe(20)
    expect(createRounds('x')).toEqual(createRounds('x', DIFFICULTIES.standard))
  })

  it('spreads equal rounds over many values instead of reusing one fallback pair', () => {
    const values = new Set(seeds.flatMap((seed) => createRounds(seed).filter((r) => r.equal).map((r) => r.left.value)))
    expect(values.size).toBeGreaterThan(20)
  })

  it('stops with a clear error when a block cannot make an equal round', () => {
    const broken: Difficulty = { ...DIFFICULTIES.standard, blocks: [['−']], numbers: { ...DIFFICULTIES.standard.numbers, '−': [[1, 1], [1, 1]] } }
    expect(() => createRounds('x', broken)).toThrow(/no two different expressions with the same value/)
  })

  it('stops with a clear error when a block cannot make a not-equal round', () => {
    // 2 ÷ 2 and 3 ÷ 3: two different expressions, but both are 1.
    const broken: Difficulty = { ...DIFFICULTIES.standard, blocks: [['÷']], numbers: { ...DIFFICULTIES.standard.numbers, '÷': [[2, 3], [1, 1]] } }
    expect(() => createRounds('x', broken)).toThrow(/no two expressions with different values/)
  })
})

describe('expressionsFor', () => {
  it('only makes subtractions that are 0 or more, and divisions that come out whole', () => {
    for (const level of levels) {
      for (const e of expressionsFor('−', DIFFICULTIES[level])) expect(e.b).toBeLessThanOrEqual(e.a)
      for (const e of expressionsFor('÷', DIFFICULTIES[level])) expect(e.a % e.b).toBe(0)
    }
  })

  it('matches the numbers the standard level was first written with', () => {
    const div = expressionsFor('÷')
    expect(Math.min(...div.map((e) => e.b))).toBe(2)
    expect(Math.max(...div.map((e) => e.b))).toBe(9)
    expect(Math.max(...div.map((e) => e.value))).toBe(12)
    expect(expressionsFor('+')).toHaveLength(400)
    expect(expressionsFor('×')).toHaveLength(121)
  })
})
