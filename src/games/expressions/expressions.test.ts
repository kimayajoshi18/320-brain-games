// Testing the Expression Equality rounds
import { describe, expect, it } from 'vitest'
import { createRounds, formatExpression, ROUND_COUNT, BLOCK_SIZE, summarize, type Expression, type Round } from './expressions.ts'

const seeds = Array.from({ length: 40 }, (_, i) => `seed-${i}`)

describe('createRounds', () => {
  it('produces exactly ROUND_COUNT rounds', () => {
    for (const seed of seeds) {
      expect(createRounds(seed)).toHaveLength(ROUND_COUNT)
    }
  })

  it('makes exactly half of the rounds equal', () => {
    for (const seed of seeds) {
      const rounds = createRounds(seed)
      expect(rounds.filter((r) => r.equal)).toHaveLength(ROUND_COUNT / 2)
    }
  })

  it('never puts the same expression on both sides', () => {
    for (const seed of seeds) {
      for (const { left, right } of createRounds(seed)) {
        const identical = left.a === right.a && left.b === right.b && left.op === right.op
        expect(identical).toBe(false)
        if (left.op === '+' || left.op === '×') {
          const swapped = left.a === right.b && left.b === right.a && left.op === right.op
          expect(swapped).toBe(false)
        }
      }
    }
  })

  it('is deterministic: the same seed always produces the same rounds', () => {
    const a = createRounds('determinism-check')
    const b = createRounds('determinism-check')
    expect(a).toEqual(b)
  })

  it('produces different rounds for different seeds', () => {
    const a = createRounds('alpha')
    const b = createRounds('beta')
    const same = a.every((r, i) => r.left.a === b[i].left.a && r.left.op === b[i].left.op && r.right.a === b[i].right.a)
    expect(same).toBe(false)
  })
})

describe('expression equality flag', () => {
  it('marks equal rounds as equal only when both sides evaluate to the same value', () => {
    for (const seed of seeds) {
      for (const round of createRounds(seed)) {
        if (round.equal) {
          expect(round.left.value).toBe(round.right.value)
        } else {
          expect(round.left.value).not.toBe(round.right.value)
        }
      }
    }
  })
})

describe('evaluate (via expression.value)', () => {
  it('addition: value equals a + b', () => {
    for (const seed of seeds) {
      for (const { left, right } of createRounds(seed)) {
        for (const expr of [left, right]) {
          if (expr.op === '+') expect(expr.value).toBe(expr.a + expr.b)
        }
      }
    }
  })

  it('subtraction: value equals a − b', () => {
    for (const seed of seeds) {
      for (const { left, right } of createRounds(seed)) {
        for (const expr of [left, right]) {
          if (expr.op === '−') expect(expr.value).toBe(expr.a - expr.b)
        }
      }
    }
  })

  it('multiplication: value equals a × b', () => {
    for (const seed of seeds) {
      for (const { left, right } of createRounds(seed)) {
        for (const expr of [left, right]) {
          if (expr.op === '×') expect(expr.value).toBe(expr.a * expr.b)
        }
      }
    }
  })

  it('division: value equals a ÷ b', () => {
    for (const seed of seeds) {
      for (const { left, right } of createRounds(seed)) {
        for (const expr of [left, right]) {
          if (expr.op === '÷') expect(expr.value).toBe(expr.a / expr.b)
        }
      }
    }
  })
})

describe('operand ranges and edge cases', () => {
  const allExpressions = (rounds: Round[]): Expression[] => rounds.flatMap((r) => [r.left, r.right])

  it('addition operands are in [1, 20]', () => {
    for (const seed of seeds) {
      for (const expr of allExpressions(createRounds(seed))) {
        if (expr.op === '+') {
          expect(expr.a).toBeGreaterThanOrEqual(1)
          expect(expr.a).toBeLessThanOrEqual(20)
          expect(expr.b).toBeGreaterThanOrEqual(1)
          expect(expr.b).toBeLessThanOrEqual(20)
        }
      }
    }
  })

  it('subtraction never produces a negative result', () => {
    for (const seed of seeds) {
      for (const expr of allExpressions(createRounds(seed))) {
        if (expr.op === '−') {
          expect(expr.a).toBeGreaterThanOrEqual(expr.b)
          expect(expr.value).toBeGreaterThanOrEqual(0)
        }
      }
    }
  })

  it('multiplication operands are in [2, 12]', () => {
    for (const seed of seeds) {
      for (const expr of allExpressions(createRounds(seed))) {
        if (expr.op === '×') {
          expect(expr.a).toBeGreaterThanOrEqual(2)
          expect(expr.a).toBeLessThanOrEqual(12)
          expect(expr.b).toBeGreaterThanOrEqual(2)
          expect(expr.b).toBeLessThanOrEqual(12)
        }
      }
    }
  })

  it('division always produces a whole number', () => {
    for (const seed of seeds) {
      for (const expr of allExpressions(createRounds(seed))) {
        if (expr.op === '÷') {
          expect(Number.isInteger(expr.value)).toBe(true)
          expect(expr.b).toBeGreaterThanOrEqual(2)
          expect(expr.b).toBeLessThanOrEqual(9)
        }
      }
    }
  })

  it('division never divides by zero', () => {
    for (const seed of seeds) {
      for (const expr of allExpressions(createRounds(seed))) {
        if (expr.op === '÷') {
          expect(expr.b).not.toBe(0)
        }
      }
    }
  })
})

describe('operator introduction per block', () => {
  it('block 1 uses only addition', () => {
    for (const seed of seeds) {
      const block1 = createRounds(seed).slice(0, BLOCK_SIZE)
      const ops = new Set(block1.flatMap((r) => [r.left.op, r.right.op]))
      expect([...ops].every((op) => op === '+')).toBe(true)
    }
  })

  it('block 2 introduces subtraction (uses + and −)', () => {
    for (const seed of seeds) {
      const block2 = createRounds(seed).slice(BLOCK_SIZE, BLOCK_SIZE * 2)
      const ops = new Set(block2.flatMap((r) => [r.left.op, r.right.op]))
      for (const op of ops) expect(['+', '−']).toContain(op)
    }
  })

  it('block 3 introduces multiplication (uses +, − and ×)', () => {
    for (const seed of seeds) {
      const block3 = createRounds(seed).slice(BLOCK_SIZE * 2, BLOCK_SIZE * 3)
      const ops = new Set(block3.flatMap((r) => [r.left.op, r.right.op]))
      for (const op of ops) expect(['+', '−', '×']).toContain(op)
    }
  })

  it('block 4 introduces division (uses all four operators)', () => {
    for (const seed of seeds) {
      const block4 = createRounds(seed).slice(BLOCK_SIZE * 3, BLOCK_SIZE * 4)
      const ops = new Set(block4.flatMap((r) => [r.left.op, r.right.op]))
      for (const op of ops) expect(['+', '−', '×', '÷']).toContain(op)
    }
  })
})

describe('formatExpression', () => {
  it('formats an addition expression', () => {
    expect(formatExpression({ a: 3, op: '+', b: 4, value: 7 })).toBe('3 + 4')
  })

  it('formats a subtraction expression', () => {
    expect(formatExpression({ a: 10, op: '−', b: 3, value: 7 })).toBe('10 − 3')
  })

  it('formats a multiplication expression', () => {
    expect(formatExpression({ a: 6, op: '×', b: 7, value: 42 })).toBe('6 × 7')
  })

  it('formats a division expression', () => {
    expect(formatExpression({ a: 12, op: '÷', b: 4, value: 3 })).toBe('12 ÷ 4')
  })
})

describe('summarize', () => {
  it('counts correct and wrong answers', () => {
    const answers = [
      { correct: true, ms: 100 },
      { correct: false, ms: 200 },
      { correct: true, ms: 300 },
    ]
    const summary = summarize(answers)
    expect(summary.correct).toBe(2)
    expect(summary.wrong).toBe(1)
  })

  it('computes average response time in ms', () => {
    const answers = [
      { correct: true, ms: 100 },
      { correct: true, ms: 200 },
      { correct: true, ms: 300 },
    ]
    expect(summarize(answers).averageMs).toBe(200)
  })

  it('returns zero averageMs for empty answers', () => {
    expect(summarize([]).averageMs).toBe(0)
    expect(summarize([]).correct).toBe(0)
    expect(summarize([]).wrong).toBe(0)
  })

  it('rounds averageMs to the nearest integer', () => {
    const answers = [
      { correct: true, ms: 101 },
      { correct: true, ms: 200 },
    ]
    expect(summarize(answers).averageMs).toBe(151)
  })

  it('handles all correct answers', () => {
    const answers = Array.from({ length: 5 }, () => ({ correct: true, ms: 100 }))
    const s = summarize(answers)
    expect(s.correct).toBe(5)
    expect(s.wrong).toBe(0)
  })

  it('handles all wrong answers', () => {
    const answers = Array.from({ length: 5 }, () => ({ correct: false, ms: 100 }))
    const s = summarize(answers)
    expect(s.correct).toBe(0)
    expect(s.wrong).toBe(5)
  })
})
