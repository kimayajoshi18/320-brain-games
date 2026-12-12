// Testing the Symbol Recall round generator
import { describe, expect, it } from 'vitest'
import {
  createRounds,
  DEFAULT_LEVELS,
  MAX_PAIRS,
  pairSchedule,
  questionCount,
  digitSum,
  DIGITS,
  isLeftAnswer,
  isOdd,
  isPrime,
  isSquare,
  PAIRS_PER_ROUND,
  QUESTION_COUNT,
  QUICK_KINDS,
  QUICK_PER_ROUND,
  quickChoices,
  quickPrompt,
  summarize,
  SYMBOLS,
  type QuickQuestion,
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

  it('asks five quick questions a round, each of a different kind, about two-digit numbers', () => {
    for (const seed of seeds) {
      for (const round of createRounds(seed)) {
        expect(round.quick).toHaveLength(QUICK_PER_ROUND)
        expect(new Set(round.quick.map((q) => q.kind)).size).toBe(QUICK_PER_ROUND)
        for (const q of round.quick) {
          expect(q.n).toBeGreaterThanOrEqual(10)
          expect(q.n).toBeLessThanOrEqual(99)
          if (q.kind === 'compare') expect(q.n).not.toBe(q.k)
        }
      }
    }
  })

  it('uses every kind, and each kind comes up with both answers', () => {
    const all = seeds.flatMap((seed) => createRounds(seed).flatMap((r) => r.quick))
    for (const kind of QUICK_KINDS) {
      const ofKind = all.filter((q) => q.kind === kind)
      expect(ofKind.some(isLeftAnswer)).toBe(true)
      expect(ofKind.some((q) => !isLeftAnswer(q))).toBe(true)
    }
  })

  it('makes rare answers like prime and square about as likely as their opposites', () => {
    const all = seeds.flatMap((seed) => createRounds(seed).flatMap((r) => r.quick))
    for (const kind of QUICK_KINDS) {
      const ofKind = all.filter((q) => q.kind === kind)
      const leftShare = ofKind.filter(isLeftAnswer).length / ofKind.length
      expect(leftShare).toBeGreaterThan(0.3)
      expect(leftShare).toBeLessThan(0.7)
    }
  })

  it('mixes up which kind comes first', () => {
    const firstKinds = new Set(seeds.map((seed) => createRounds(seed)[0].quick[0].kind))
    expect(firstKinds.size).toBeGreaterThan(3)
  })
})

describe('quick questions', () => {
  const q = (kind: QuickQuestion['kind'], n: number, k = 0): QuickQuestion => ({ kind, n, k })

  it('knows primes, squares and digit sums', () => {
    expect([11, 37, 53, 97].every(isPrime)).toBe(true)
    expect([10, 25, 49, 51, 57, 91].some(isPrime)).toBe(false)
    expect([16, 49, 81].every(isSquare)).toBe(true)
    expect([15, 50, 80].some(isSquare)).toBe(false)
    expect(digitSum(73)).toBe(10)
    expect(digitSum(99)).toBe(18)
  })

  it('takes the left button as the answer only when it is true', () => {
    expect(isLeftAnswer(q('oddEven', 37))).toBe(true)
    expect(isLeftAnswer(q('oddEven', 46))).toBe(false)
    expect(isLeftAnswer(q('prime', 37))).toBe(true)
    expect(isLeftAnswer(q('prime', 51))).toBe(false)
    expect(isLeftAnswer(q('multiple', 52, 4))).toBe(true)
    expect(isLeftAnswer(q('multiple', 52, 3))).toBe(false)
    expect(isLeftAnswer(q('compare', 68, 50))).toBe(true)
    expect(isLeftAnswer(q('compare', 32, 50))).toBe(false)
    expect(isLeftAnswer(q('square', 49))).toBe(true)
    expect(isLeftAnswer(q('square', 48))).toBe(false)
    expect(isLeftAnswer(q('digitSum', 74, 10))).toBe(true)
    expect(isLeftAnswer(q('digitSum', 73, 10))).toBe(false)
  })

  it('words each kind with its own question and buttons', () => {
    expect(quickPrompt(q('oddEven', 46))).toBe('Odd or even?')
    expect(quickChoices(q('oddEven', 46))).toEqual(['Odd', 'Even'])
    expect(quickChoices(q('prime', 37))).toEqual(['Prime', 'Not prime'])
    expect(quickPrompt(q('multiple', 52, 4))).toBe('Is it a multiple of 4?')
    expect(quickChoices(q('multiple', 52, 4))).toEqual(['Multiple of 4', 'Not a multiple'])
    expect(quickChoices(q('compare', 68, 50))).toEqual(['More than 50', 'Less than 50'])
    expect(quickChoices(q('square', 49))).toEqual(['Square', 'Not square'])
    expect(quickChoices(q('digitSum', 73, 10))).toEqual(['More than 10', '10 or less'])
    const prompts = new Set(QUICK_KINDS.map((kind) => quickPrompt(q(kind, 20, 5))))
    expect(prompts.size).toBe(QUICK_KINDS.length)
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

describe('level config', () => {
  it('generates the schedule from the config instead of a fixed list', () => {
    expect(pairSchedule()).toEqual([3, 4, 5, 6])
    expect(pairSchedule({ ...DEFAULT_LEVELS, rounds: 3, startPairs: 2, pairsStep: 2 })).toEqual([2, 4, 6])
  })

  it('never asks for more pairs than there are symbols or numbers', () => {
    const config = { ...DEFAULT_LEVELS, rounds: 10, startPairs: 5, pairsStep: 3 }
    expect(Math.max(...pairSchedule(config))).toBe(MAX_PAIRS)
    expect(() => createRounds('big', config)).not.toThrow()
  })

  it('builds rounds and quick questions from a custom config', () => {
    const rounds = createRounds('custom', { rounds: 2, startPairs: 4, pairsStep: 1, quickPerRound: 3 })
    expect(rounds.map((r) => r.pairs.length)).toEqual([4, 5])
    for (const r of rounds) expect(r.quick).toHaveLength(3)
    expect(questionCount(rounds.map((r) => r.pairs.length))).toBe(9)
  })
})
