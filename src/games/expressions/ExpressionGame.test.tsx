// Testing the Expression Equality screen: the daily rounds and the saved result
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGuestState } from '../../state/store.ts'
import { makeResult, TODAY } from '../../test/fixtures.ts'
import { renderWithApp } from '../../test/render.tsx'
import ExpressionGame from './ExpressionGame.tsx'
import { createRounds, formatExpression, ROUND_COUNT } from './expressions.ts'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const firstCard = () => screen.getByTestId('expression-card').textContent

describe('ExpressionGame', () => {
  it('deals every player the same daily rounds, whatever they have played before', () => {
    const rounds = createRounds(`expressions:${TODAY}`)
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
