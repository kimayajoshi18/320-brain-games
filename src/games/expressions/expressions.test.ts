// Testing the Expression Equality rounds
import { describe, expect, it } from 'vitest'
import { createRounds, ROUND_COUNT } from './expressions.ts'

describe('createRounds', () => {
  const seeds = Array.from({ length: 40 }, (_, i) => `seed-${i}`)

  it('never puts the same expression on both sides', () => {
    for (const seed of seeds) {
      for (const { left, right } of createRounds(seed)) {
        const swapped = left.a === right.b && left.b === right.a && left.op === right.op
        expect(left.a === right.a && left.b === right.b && left.op === right.op).toBe(false)
        if (left.op === '+' || left.op === '×') expect(swapped).toBe(false)
      }
    }
  })

  it('makes exactly half of the rounds equal', () => {
    for (const seed of seeds) {
      const rounds = createRounds(seed)
      expect(rounds).toHaveLength(ROUND_COUNT)
      expect(rounds.filter((r) => r.equal)).toHaveLength(ROUND_COUNT / 2)
    }
  })
})
