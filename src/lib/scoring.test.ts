// Testing the points shared by all three games
import { describe, expect, it } from 'vitest'
import { colorsPoints, MISTAKE_PENALTY_SECONDS, memoryPoints, numbersPoints, penaltySeconds, symbolsPoints, unfinishedPoints } from './scoring.ts'

describe('penaltySeconds', () => {
  it('adds 3 seconds per mistake and 5 per hint', () => {
    expect(penaltySeconds({})).toBe(0)
    expect(penaltySeconds({ mistakes: 2 })).toBe(6)
    expect(penaltySeconds({ hints: 2 })).toBe(10)
    expect(penaltySeconds({ mistakes: 1, hints: 1 })).toBe(8)
  })
})

describe('colorsPoints', () => {
  it('gives 750 plus 6 points for each second under 90', () => {
    expect(colorsPoints({ seconds: 60 })).toBe(930)
    expect(colorsPoints({ seconds: 90 })).toBe(750)
  })

  it('never goes below 750 for a finished round', () => {
    expect(colorsPoints({ seconds: 300 })).toBe(750)
    expect(colorsPoints({ seconds: 80, wrongTaps: 10, hints: 5 })).toBe(750)
  })

  it('counts a hint as 5 seconds and a wrong tap as 3', () => {
    expect(colorsPoints({ seconds: 60, hints: 1 })).toBe(900)
    expect(colorsPoints({ seconds: 60, wrongTaps: 1 })).toBe(912)
  })
})

describe('memoryPoints and numbersPoints', () => {
  it('use the same scale as colors', () => {
    expect(memoryPoints({ seconds: 60 })).toBe(930)
    expect(numbersPoints({ seconds: 60 })).toBe(930)
  })

  it('charge mistakes and hints the same way', () => {
    expect(memoryPoints({ seconds: 60, wrongPairs: 2, hints: 1 })).toBe(930 - 11 * 6)
    expect(numbersPoints({ seconds: 60, wrongEntries: 2, hints: 1 })).toBe(930 - 11 * 6)
  })
})

describe('symbolsPoints', () => {
  it('uses the same scale as the other games', () => {
    expect(symbolsPoints({ seconds: 0 })).toBe(1290)
    expect(symbolsPoints({ seconds: 60 })).toBe(930)
    expect(symbolsPoints({ seconds: 90 })).toBe(750)
  })

  it('never goes below 750 for a finished game', () => {
    expect(symbolsPoints({ seconds: 300 })).toBe(750)
    expect(symbolsPoints({ seconds: 60, wrongAnswers: 18 })).toBe(750)
  })

  it('counts each wrong answer as 3 seconds', () => {
    expect(symbolsPoints({ seconds: 60, wrongAnswers: 1 })).toBe(930 - MISTAKE_PENALTY_SECONDS * 6)
    expect(symbolsPoints({ seconds: 60, wrongAnswers: 2 })).toBe(930 - 2 * MISTAKE_PENALTY_SECONDS * 6)
  })

  it('counts no wrong answers when none are given', () => {
    expect(symbolsPoints({ seconds: 60 })).toBe(symbolsPoints({ seconds: 60, wrongAnswers: 0 }))
  })
})

describe('unfinishedPoints', () => {
  it('gives the share of 750 for the part that was done, with no speed points', () => {
    expect(unfinishedPoints(0)).toBe(0)
    expect(unfinishedPoints(0.5)).toBe(375)
    expect(unfinishedPoints(1)).toBe(750)
  })

  it('stays between 0 and 750', () => {
    expect(unfinishedPoints(-1)).toBe(0)
    expect(unfinishedPoints(2)).toBe(750)
  })
})

describe('symbolsPoints', () => {
  it('counts a wrong number and a wrong quick answer as 3 seconds each', () => {
    expect(symbolsPoints({ seconds: 30 })).toBe(1110)
    expect(symbolsPoints({ seconds: 30, wrongAnswers: 1 })).toBe(1092)
    expect(symbolsPoints({ seconds: 30, wrongQuick: 1 })).toBe(1092)
    expect(symbolsPoints({ seconds: 30, wrongAnswers: 1, wrongQuick: 2 })).toBe(1056)
  })
})
