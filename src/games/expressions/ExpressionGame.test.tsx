// Testing the Expression Equality game screen: scoring and saving the result
import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MISTAKE_PENALTY_SECONDS, numbersPoints } from '../../lib/scoring.ts'
import { createGuestState } from '../../state/store.ts'
import { TODAY } from '../../test/fixtures.ts'
import { renderWithApp } from '../../test/render.tsx'
import ExpressionGame from './ExpressionGame.tsx'
import { createRounds, ROUND_COUNT } from './expressions.ts'

// A guest who hasn't played yet gets this seed, so the test can rebuild the rounds.
const rounds = createRounds(`expressions:${TODAY}:0`)

const press = (equal: boolean) => fireEvent.keyDown(window, { key: equal ? 'e' : 'n' })

/** Answers every round, getting the first `wrong` of them wrong, waiting out the feedback each time. */
function playThrough(wrong: number) {
  rounds.forEach((round, i) => {
    press(i < wrong ? !round.equal : round.equal)
    // Longer than the feedback pause, and after the last answer, longer than the pause before saving.
    act(() => void vi.advanceTimersByTime(1000))
  })
}

function play() {
  return renderWithApp(<ExpressionGame />, { state: createGuestState(TODAY), route: '/play/numbers/expressions' })
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('ExpressionGame', () => {
  it('shows the first round and counts correct answers', () => {
    play()
    expect(screen.getByText(`Round 1 of ${ROUND_COUNT}`)).toBeInTheDocument()
    press(rounds[0].equal)
    expect(screen.getByText('1 correct')).toBeInTheDocument()
    expect(screen.getByText('✓ Correct')).toBeInTheDocument()
  })

  it('saves a perfect game as a Numbers result whose points match its time', () => {
    const { actions } = play()
    playThrough(0)

    expect(actions.recordResult).toHaveBeenCalledOnce()
    const result = vi.mocked(actions.recordResult).mock.calls[0][0]
    expect(result.gameId).toBe('numbers')
    expect(result.highlight).toBe(`${ROUND_COUNT}/${ROUND_COUNT}`)
    expect(result.stats).toContain('No mistakes')
    expect(result.details).toMatchObject({ correct: ROUND_COUNT, wrong: 0, rounds: ROUND_COUNT })
    expect(result.points).toBe(numbersPoints({ seconds: result.durationSec }))
  })

  it('charges a time penalty for each wrong answer, in both the saved time and the points', () => {
    const { actions } = play()
    playThrough(2)

    const result = vi.mocked(actions.recordResult).mock.calls[0][0]
    expect(result.details).toMatchObject({ correct: ROUND_COUNT - 2, wrong: 2 })
    expect(result.stats).toContain('2 wrong answers')
    // The saved time includes the penalties; the points add them back to the raw clock time.
    const rawSeconds = result.durationSec - 2 * MISTAKE_PENALTY_SECONDS
    expect(result.points).toBe(numbersPoints({ seconds: rawSeconds, wrongEntries: 2 }))
  })

  it('never saves a score the database would reject for its time', () => {
    const { actions } = play()
    playThrough(0)
    const { points, durationSec } = vi.mocked(actions.recordResult).mock.calls[0][0]
    // supabase/score_validation.sql: score <= 750 + (90 - duration) * 6, and never above 1290.
    expect(points).toBeLessThanOrEqual(1290)
    expect(points).toBeLessThanOrEqual(750 + Math.max(0, 90 - durationSec) * 6 + 6)
  })
})
