// Testing the Expression Equality game screen
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MISTAKE_PENALTY_SECONDS, numbersPoints } from '../../lib/scoring.ts'
import { createGuestState } from '../../state/store.ts'
import { makeResult, TODAY } from '../../test/fixtures.ts'
import { renderWithApp } from '../../test/render.tsx'
import ExpressionGame from './ExpressionGame.tsx'
import { createRounds, formatExpression, ROUND_COUNT } from './expressions.ts'

const firstCard = () => screen.getByTestId('expression-card').textContent

function answerEqual() {
  fireEvent.click(screen.getByRole('button', { name: /^Equal/ }))
  act(() => vi.advanceTimersByTime(1000))
}

function answerNotEqual() {
  fireEvent.click(screen.getByRole('button', { name: /^Not Equal/ }))
  act(() => vi.advanceTimersByTime(1000))
}

function answerCorrectly(round: { equal: boolean }) {
  if (round.equal) answerEqual()
  else answerNotEqual()
}

function answerWrongly(round: { equal: boolean }) {
  if (round.equal) answerNotEqual()
  else answerEqual()
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('ExpressionGame', () => {
  const state = createGuestState(TODAY)
  // A guest who hasn't played today gets the daily rounds, so the test can rebuild them.
  const rounds = createRounds(`expressions:${TODAY}`)
  const start = () => renderWithApp(<ExpressionGame />, { state, route: '/play/numbers/expressions' })

  it('shows two expressions, Equal/Not Equal buttons and the progress', () => {
    start()
    expect(screen.getByText(formatExpression(rounds[0].left))).toBeInTheDocument()
    expect(screen.getByText(formatExpression(rounds[0].right))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Equal/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Not Equal/ })).toBeInTheDocument()
    expect(screen.getByText(`Round 1 of ${ROUND_COUNT}`)).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })

  it('marks a correct answer with a checkmark', () => {
    start()
    if (rounds[0].equal) {
      fireEvent.click(screen.getByRole('button', { name: /^Equal/ }))
    } else {
      fireEvent.click(screen.getByRole('button', { name: /^Not Equal/ }))
    }
    expect(screen.getByRole('status')).toHaveTextContent('✓ Correct')
  })

  it('marks a wrong answer and shows the right answer', () => {
    start()
    if (rounds[0].equal) {
      fireEvent.click(screen.getByRole('button', { name: /^Not Equal/ }))
      expect(screen.getByRole('status')).toHaveTextContent('✗ Wrong — they are equal')
    } else {
      fireEvent.click(screen.getByRole('button', { name: /^Equal/ }))
      expect(screen.getByRole('status')).toHaveTextContent('✗ Wrong — they are not equal')
    }
    expect(screen.getByRole('timer')).toHaveTextContent(`+${MISTAKE_PENALTY_SECONDS}s`)
  })

  it('advances to the next round after feedback', () => {
    start()
    answerCorrectly(rounds[0])
    expect(screen.getByText(`Round 2 of ${ROUND_COUNT}`)).toBeInTheDocument()
    expect(screen.getByText(formatExpression(rounds[1].left))).toBeInTheDocument()
    expect(screen.getByText(formatExpression(rounds[1].right))).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  })

  it('ignores clicks while feedback is showing', () => {
    start()
    // Answer round 1 correctly but DON'T advance the timer — feedback is still visible
    if (rounds[0].equal) {
      fireEvent.click(screen.getByRole('button', { name: /^Equal/ }))
    } else {
      fireEvent.click(screen.getByRole('button', { name: /^Not Equal/ }))
    }
    expect(screen.getByRole('status')).toHaveTextContent('✓ Correct')
    // Click again while feedback is still showing — should be ignored
    fireEvent.click(screen.getByRole('button', { name: /^Equal/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Not Equal/ }))
    // Still on round 1's feedback, progress hasn't jumped past round 2
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  })

  it('takes keyboard shortcuts: E for equal, N for not equal', () => {
    start()
    if (rounds[0].equal) {
      fireEvent.keyDown(window, { key: 'e' })
    } else {
      fireEvent.keyDown(window, { key: 'n' })
    }
    expect(screen.getByRole('status')).toHaveTextContent('✓ Correct')
  })

  it('takes number keys: 1 for equal, 2 for not equal', () => {
    start()
    if (rounds[0].equal) {
      fireEvent.keyDown(window, { key: '1' })
    } else {
      fireEvent.keyDown(window, { key: '2' })
    }
    expect(screen.getByRole('status')).toHaveTextContent('✓ Correct')
  })

  it('saves accuracy, response time and points once every round is answered', () => {
    const { actions } = start()
    rounds.forEach((round, i) => {
      if (i === 3) answerWrongly(round)
      else answerCorrectly(round)
    })

    expect(actions.recordResult).toHaveBeenCalledTimes(1)
    const result = vi.mocked(actions.recordResult).mock.calls[0][0]
    expect(result).toMatchObject({ gameId: 'numbers', highlight: `${ROUND_COUNT - 1}/${ROUND_COUNT}` })
    expect(result.stats[0]).toBe(`${ROUND_COUNT - 1} of ${ROUND_COUNT} correct`)
    expect(result.stats[1]).toMatch(/^\d+\.\d\ds per answer$/)
    expect(result.stats).toContain('1 wrong answer')
    expect(result.details).toMatchObject({ correct: ROUND_COUNT - 1, wrong: 1, rounds: ROUND_COUNT })
    expect(result.details?.avgResponseMs).toBeGreaterThanOrEqual(0)
    const clockSeconds = result.durationSec - MISTAKE_PENALTY_SECONDS
    expect(result.points).toBe(numbersPoints({ seconds: clockSeconds, wrongEntries: 1 }))
  })

  it('reports no mistakes when all answers are correct', () => {
    const { actions } = start()
    rounds.forEach((round) => answerCorrectly(round))

    const result = vi.mocked(actions.recordResult).mock.calls[0][0]
    expect(result.highlight).toBe(`${ROUND_COUNT}/${ROUND_COUNT}`)
    expect(result.details).toMatchObject({ correct: ROUND_COUNT, wrong: 0 })
    expect(result.stats).toContain('No mistakes')
  })

  it('accumulates penalties for multiple wrong answers', () => {
    const { actions } = start()
    let wrongCount = 0
    rounds.forEach((round, i) => {
      if (i < 3) { answerWrongly(round); wrongCount++ }
      else answerCorrectly(round)
    })

    const result = vi.mocked(actions.recordResult).mock.calls[0][0]
    expect(result.details?.wrong).toBe(wrongCount)
    const expectedPenalty = wrongCount * MISTAKE_PENALTY_SECONDS
    const clockSeconds = result.durationSec - expectedPenalty
    expect(result.points).toBe(numbersPoints({ seconds: clockSeconds, wrongEntries: wrongCount }))
  })

  it('deals every player the same daily rounds, whatever they have played before', () => {
    const sides = `${formatExpression(rounds[0].left)}?${formatExpression(rounds[0].right)}`

    renderWithApp(<ExpressionGame />, { state: createGuestState(TODAY) })
    expect(firstCard()).toContain(sides)
    cleanup()

    renderWithApp(<ExpressionGame />, { state: { ...createGuestState(TODAY), gamesPlayed: 37 } })
    expect(firstCard()).toContain(sides)
  })

  it('deals practice rounds that depend on how many games were played', () => {
    const played = (n: number) => {
      const state = { ...createGuestState(TODAY), gamesPlayed: n, todayResults: { numbers: makeResult('numbers') } }
      renderWithApp(<ExpressionGame />, { state })
      const text = Array.from({ length: 5 }, () => {
        const card = firstCard()
        fireEvent.keyDown(window, { key: 'e' })
        act(() => vi.advanceTimersByTime(1000))
        return card
      }).join('|')
      cleanup()
      return text
    }
    expect(played(3)).not.toBe(played(4))
  })

  it('saves a result with every round once the last answer is in', () => {
    const { actions } = renderWithApp(<ExpressionGame />, { state: createGuestState(TODAY) })
    for (let i = 0; i < ROUND_COUNT; i++) {
      fireEvent.keyDown(window, { key: 'e' })
      act(() => vi.advanceTimersByTime(1000))
    }
    expect(actions.recordResult).toHaveBeenCalledOnce()
    const saved = vi.mocked(actions.recordResult).mock.calls[0][0]
    expect(saved.gameId).toBe('numbers')
    expect(saved.details).toMatchObject({ rounds: ROUND_COUNT })
    expect(saved.details!.correct + saved.details!.wrong).toBe(ROUND_COUNT)
  })
})
