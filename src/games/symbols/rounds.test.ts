// Testing the Symbol Recall round generator
import { describe, expect, it } from 'vitest'
import {
  createRounds,
  DIGITS,
  DISTRACTORS_PER_ROUND,
  isOdd,
  PAIRS_PER_ROUND,
  QUESTION_COUNT,
  summarize,
  SYMBOLS,
} from './rounds.ts'

describe('isOdd', () =>{
  it('tells odd from even at the ends of the two-digit range', () => {
    expect(isOdd(10)).toBe(false)
    expect(isOdd(11)).toBe(true)
    expect(isOdd(98)).toBe(false)
    expect(isOdd(99)).toBe(true)
  })
})

describe('round settings', () => {
  it('never needs more pairs than there are numbers or symbols to draw from', () => {
    const most = Math.max(...PAIRS_PER_ROUND)
    expect(most).toBeLessThanOrEqual(DIGITS.length)
    expect(most).toBeLessThanOrEqual(Object.keys(SYMBOLS).length)
  })

  it('gives every symbol its own name for screen readers', () => {
    const names = Object.values(SYMBOLS)
    expect(names.every((name) => name.trim().length > 0)).toBe(true)
    expect(new Set(names).size).toBe(names.length)
  })
})

describe('createRounds', () => {
  const seeds = Array.from({ length: 50 }, (_, i) => `symbols:test:${i}`)

  it('builds one round per entry in PAIRS_PER_ROUND, even from an empty seed', () => {
    const rounds = createRounds('')
    expect(rounds).toHaveLength(PAIRS_PER_ROUND.length)
    expect(rounds.map((r) => r.pairs.length)).toEqual(PAIRS_PER_ROUND)
  })

  it('leaves the shared symbol and number lists untouched', () => {
    const digits = [...DIGITS]
    const symbols = { ...SYMBOLS }
    for (const seed of seeds) createRounds(seed)
    expect(DIGITS).toEqual(digits)
    expect(SYMBOLS).toEqual(symbols)
  })

  it('usually asks the symbols in a different order than they were shown', () => {
    // A shuffle can land on the same order by chance, so this checks most rounds, not every one.
    const rounds = seeds.flatMap((seed) => createRounds(seed))
    const reordered = rounds.filter((r) => r.questions.some((q, i) => q.symbol !== r.pairs[i].symbol))
    expect(reordered.length).toBeGreaterThan(rounds.length * 0.75)
  })

  it('builds the same rounds from the same seed, and different ones from another seed', () => {
    expect(createRounds('a')).toEqual(createRounds('a'))
    expect(createRounds('a')).not.toEqual(createRounds('b'))
  })

  it('starts with 3 pairs and adds one each round', () => {
    expect(PAIRS_PER_ROUND).toEqual([3, 4, 5, 6])
    expect(QUESTION_COUNT).toBe(18)
    for (const seed of seeds) {
      expect(createRounds(seed).map((r) => r.pairs.length)).toEqual(PAIRS_PER_ROUND)
    }
  })

  it('never gives two symbols in a round the same number, or repeats a symbol', () => {
    for (const seed of seeds) {
      for (const round of createRounds(seed)) {
        expect(new Set(round.pairs.map((p) => p.symbol)).size).toBe(round.pairs.length)
        expect(new Set(round.pairs.map((p) => p.number)).size).toBe(round.pairs.length)
        for (const p of round.pairs) {
          expect(Object.keys(SYMBOLS)).toContain(p.symbol)
          expect(DIGITS).toContain(p.number)
        }
      }
    }
  })

  it('asks every studied pair exactly once', () => {
    for (const seed of seeds) {
      for (const round of createRounds(seed)) {
        expect([...round.questions].sort((a, b) => a.number - b.number)).toEqual(
          [...round.pairs].sort((a, b) => a.number - b.number),
        )
      }
    }
  })

  it('picks the pairs at random rather than from a fixed list', () => {
    const firstRounds = seeds.map((seed) => JSON.stringify(createRounds(seed)[0].pairs))
    expect(new Set(firstRounds).size).toBeGreaterThan(seeds.length * 0.9)
    const usedSymbols = new Set(seeds.flatMap((seed) => createRounds(seed).flatMap((r) => r.pairs.map((p) => p.symbol))))
    expect(usedSymbols.size).toBe(Object.keys(SYMBOLS).length)
  })

  it('gives each round two-digit odd-or-even numbers, both odd and even', () => {
    const all = seeds.flatMap((seed) => createRounds(seed).flatMap((r) => r.distractors))
    for (const seed of seeds) {
      for (const round of createRounds(seed)) expect(round.distractors).toHaveLength(DISTRACTORS_PER_ROUND)
    }
    expect(all.every((n) => n >= 10 && n <= 99)).toBe(true)
    expect(all.some(isOdd)).toBe(true)
    expect(all.some((n) => !isOdd(n))).toBe(true)
  })
})

describe('summarize', () => {
  it('counts right and wrong answers, averages the response time and adds up the seconds', () => {
    expect(
      summarize([
        { correct: true, ms: 600 },
        { correct: false, ms: 1000 },
        { correct: true, ms: 801 },
      ]),
    ).toEqual({ correct: 2, wrong: 1, averageMs: 800, seconds: 2.401 })
  })

  it('reports zeros with no answers', () => {
    expect(summarize([])).toEqual({ correct: 0, wrong: 0, averageMs: 0, seconds: 0 })
  })
})

  it('counts a game with every answer wrong', () => {
    expect(
      summarize([
        { correct: false, ms: 500 },
        { correct: false, ms: 1500 },
      ]),
    ).toEqual({ correct: 0, wrong: 2, averageMs: 1000, seconds: 2 })
  })

  it('handles a single answer', () => {
    expect(summarize([{ correct: true, ms: 1234 }])).toEqual({ correct: 1, wrong: 0, averageMs: 1234, seconds: 1.234 })
  })

  it('rounds the average to a whole millisecond', () => {
    expect(
      summarize([
        { correct: true, ms: 1 },
        { correct: true, ms: 2 },
      ]).averageMs,
    ).toBe(2)
  })

  it('accepts an instant answer', () => {
    expect(summarize([{ correct: true, ms: 0 }])).toEqual({ correct: 1, wrong: 0, averageMs: 0, seconds: 0 })
  })
