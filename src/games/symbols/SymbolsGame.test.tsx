// Testing the Symbol Recall game screen
import { act, fireEvent, screen, within } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MISTAKE_PENALTY_SECONDS, symbolsPoints } from '../../lib/scoring.ts'
import { createGuestState } from '../../state/store.ts'
import type { AppState } from '../../state/types.ts'
import { makeResult, TODAY } from '../../test/fixtures.ts'
import { renderWithApp } from '../../test/render.tsx'
import {
  createRounds,
  isLeftAnswer,
  QUESTION_COUNT,
  QUICK_PER_ROUND,
  quickChoices,
  quickPrompt,
  SYMBOLS,
  type QuickQuestion,
  type Round,
} from './rounds.ts'
import SymbolsGame, { STUDY_MS_PER_PAIR } from './SymbolsGame.tsx'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

/** Clicks the button for a quick question: the right answer, or the other one. */
function answerQuick(q: QuickQuestion, { right = true } = {}) {
  const [left, other] = quickChoices(q)
  click(isLeftAnswer(q) === right ? left : other)
}

/** Moves on from studying and answers the quick questions, getting the ones at `wrongAt` wrong. */
function getToRecall(round: Round, wrongAt: number[] = []) {
  click('I’ve got them')
  round.quick.forEach((q, i) => answerQuick(q, { right: !wrongAt.includes(i) }))
}

/** Picks a number, then lets the right/wrong mark finish. */
function recall(n: number) {
  click(String(n))
  act(() => vi.advanceTimersByTime(1000))
}

const wrongNumber = (n: number) => (n === 9 ? 1 : n + 1)

// The same pauses as FEEDBACK_MS and FINISH_MS in SymbolsGame.tsx, which doesn't export them.
const FEEDBACK_MS = { right: 450, wrong: 900 }
const FINISH_MS = 900

// A day on which Symbol Recall is one of the daily games.
const DAILY_DAY = '2026-12-01'

const press = (key: string, options: Partial<KeyboardEventInit> = {}) => fireEvent.keyDown(window, { key, ...options })
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

const STUDY_PROMPT = 'Remember which number goes with each symbol.'
const ODD_EVEN_PROMPT = 'Quick: is this number odd or even?'
const RECALL_PROMPT = 'Which number went with this symbol?'

const pairList = () => screen.queryByRole('list', { name: 'Pairs to remember' })
const progress = () => screen.getByRole('progressbar', { name: 'Symbols answered' })
const timer = () => screen.getByRole('timer')

/** Answers the odd-or-even questions, all right or all wrong. */
function answerOddEven(round: Round, { wrong = false } = {}) {
  for (const n of round.distractors) click(isOdd(n) !== wrong ? /^Odd/ : /^Even/)
}

/** The pairs on the study screen, as symbol name and number. */
function shownPairs() {
  return within(pairList()!)
    .getAllByRole('listitem')
    .map((item) => ({
      name: within(item).getByRole('img').getAttribute('aria-label'),
      number: Number(item.querySelector('.symbols-number')?.textContent),
    }))
}

const expectedPairs = (round: Round) => round.pairs.map((p) => ({ name: SYMBOLS[p.symbol], number: p.number }))

describe('SymbolsGame', () => {
  // TODAY is before Symbol Recall joined the daily games, so a guest gets the practice seed for 0 games played.
  const rounds = createRounds(`symbols:${TODAY}:0`)
  //const start = () => renderWithApp(<SymbolsGame />, { state: createGuestState(TODAY), route: '/play/symbols' })
  const start = (state: AppState = createGuestState(TODAY)) =>
    renderWithApp(<SymbolsGame />, { state, route: '/play/symbols' })

  /** Starts the game inside routes, so moving to the results page can be seen. */
  const startWithRoutes = () =>
    renderWithApp(
      <Routes>
        <Route path="/play/symbols" element={<SymbolsGame />} />
        <Route path="/results" element={<p>Results page</p>} />
      </Routes>,
      { state: createGuestState(TODAY), route: '/play/symbols' },
    )

  /**
   * Answers every symbol in one round, waiting `thinkMs` before each answer. It waits exactly the
   * feedback pause after each one, so the next symbol's time starts at zero. If `wrongAt` includes
   * the last question, the game ends on that answer and the finish pause is left to the test.
   */
  function playRound(round: Round, { first = 0, wrongAt = [] as number[], thinkMs = 0, last = false } = {}) {
    round.questions.forEach((q, i) => {
      const wrong = wrongAt.includes(first + i)
      wait(thinkMs)
      click(String(wrong ? wrongNumber(q.number) : q.number))
      if (!(last && i === round.questions.length - 1)) wait(wrong ? FEEDBACK_MS.wrong : FEEDBACK_MS.right)
    })
  }

  /**
   * Plays the whole game. `wrongAt` lists which of the 18 symbols (counting from 0) to miss.
   * Stops right after the last answer, before the pause that saves the result.
   */
  function playAll({ wrongAt = [] as number[], thinkMs = 1000, oddEvenWrong = false } = {}) {
    let first = 0
    rounds.forEach((round, r) => {
      click('I’ve got them')
      answerOddEven(round, { wrong: oddEvenWrong })
      playRound(round, { first, wrongAt, thinkMs, last: r === rounds.length - 1 })
      first += round.questions.length
    })
  }

  const savedResult = (actions: ReturnType<typeof start>['actions']) => vi.mocked(actions.recordResult).mock.calls[0][0]

    describe('task switching', () => {
    it.each([
      ['Enter', 'Enter'],
      ['Space', ' '],
    ])('moves on from studying with %s', (_, key) => {
      start()
      press(key)
      expect(pairList()).not.toBeInTheDocument()
      expect(screen.getByTestId('symbols-distractor')).toBeInTheDocument()
    })

    it('gives a bigger round more time to study', () => {
      start()
      getToRecall(rounds[0])
      playRound(rounds[0])
      // Round 2 has 4 pairs, and its study time started when the last mark of round 1 went away.
      expect(screen.getByText('Round 2 of 4 · 4 pairs')).toBeInTheDocument()
      wait(4 * STUDY_MS_PER_PAIR - 1)
      expect(pairList()).toBeInTheDocument()
      wait(1)
      expect(pairList()).not.toBeInTheDocument()
      expect(screen.getByTestId('symbols-distractor')).toBeInTheDocument()
    })

    it('cancels the study timer when the player moves on early', () => {
      start()
      getToRecall(rounds[0])
      // If the old timer were still set, it would throw the player back to the odd-or-even task.
      wait(3 * STUDY_MS_PER_PAIR)
      expect(screen.getByText(RECALL_PROMPT)).toBeInTheDocument()
      expect(screen.queryByTestId('symbols-distractor')).not.toBeInTheDocument()
    })

    it('shows each odd-or-even number in turn, then asks for the symbols', () => {
      start()
      click('I’ve got them')
      rounds[0].distractors.forEach((n) => {
        expect(screen.getByText(ODD_EVEN_PROMPT)).toBeInTheDocument()
        expect(screen.getByTestId('symbols-distractor')).toHaveTextContent(String(n))
        click(isOdd(n) ? /^Odd/ : /^Even/)
      })
      expect(screen.queryByTestId('symbols-distractor')).not.toBeInTheDocument()
      expect(screen.getByText(RECALL_PROMPT)).toBeInTheDocument()
    })

    it('takes the O and E keys in either case', () => {
      start()
      press('Enter')
      rounds[0].distractors.forEach((n, i) => {
        const key = isOdd(n) ? 'o' : 'e'
        press(i % 2 ? key.toUpperCase() : key)
      })
      expect(screen.getByText(RECALL_PROMPT)).toBeInTheDocument()
    })

    it('moves on after a wrong odd-or-even answer without a time penalty', () => {
      start()
      click('I’ve got them')
      answerOddEven(rounds[0], { wrong: true })
      expect(screen.getByText(RECALL_PROMPT)).toBeInTheDocument()
      expect(timer()).toHaveAccessibleName('Time 0:00')
      expect(timer()).not.toHaveTextContent('+')
    })

    it('changes the prompt with each part of the round', () => {
      start()
      expect(screen.getByText(STUDY_PROMPT)).toBeInTheDocument()
      click('I’ve got them')
      expect(screen.getByText(ODD_EVEN_PROMPT)).toBeInTheDocument()
      answerOddEven(rounds[0])
      expect(screen.getByText(RECALL_PROMPT)).toBeInTheDocument()
      expect(screen.queryByText(STUDY_PROMPT)).not.toBeInTheDocument()
    })
  })

  describe('recall questions', () => {
    it('offers a button for each number from 1 to 9', () => {
      start()
      getToRecall(rounds[0])
      const buttons = within(screen.getByRole('group', { name: 'Number' })).getAllByRole('button')
      expect(buttons.map((b) => b.textContent)).toEqual(DIGITS.map(String))
    })

    it('marks the wrong pick and shows the right number after a miss', () => {
      start()
      getToRecall(rounds[0])
      const q = rounds[0].questions[0]
      const wrong = wrongNumber(q.number)
      click(String(wrong))

      expect(screen.getByRole('status')).toHaveTextContent(`✗ It was ${q.number}`)
      expect(screen.getByRole('button', { name: String(q.number) })).toHaveClass('is-answer')
      expect(screen.getByRole('button', { name: String(wrong) })).toHaveClass('is-chosen')
      expect(screen.getByRole('status').closest('.symbols-card')).toHaveClass('is-wrong')
    })

    it('marks only the chosen number after a right answer', () => {
      start()
      getToRecall(rounds[0])
      const q = rounds[0].questions[0]
      click(String(q.number))

      const button = screen.getByRole('button', { name: String(q.number) })
      expect(button).toHaveClass('is-chosen')
      expect(button).not.toHaveClass('is-answer')
      expect(screen.getByRole('status').closest('.symbols-card')).toHaveClass('is-right')
    })

    it('ignores more answers while the mark is showing', () => {
      start()
      getToRecall(rounds[0])
      const q = rounds[0].questions[0]
      click(String(wrongNumber(q.number)))
      click(String(q.number))
      press(String(q.number))

      expect(progress()).toHaveAttribute('aria-valuenow', '1')
      expect(screen.getByText('0 correct')).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent(`✗ It was ${q.number}`)
    })

    it('moves on quickly after a right answer', () => {
      start()
      getToRecall(rounds[0])
      const [first, second] = rounds[0].questions
      click(String(first.number))
      wait(FEEDBACK_MS.right - 1)
      expect(screen.getByRole('status')).toHaveTextContent('✓ Correct')
      wait(1)
      expect(screen.getByRole('status')).toBeEmptyDOMElement()
      expect(screen.getByRole('img', { name: SYMBOLS[second.symbol] })).toBeInTheDocument()
    })

    it('keeps a miss up longer, so the answer can be read', () => {
      start()
      getToRecall(rounds[0])
      const [first, second] = rounds[0].questions
      click(String(wrongNumber(first.number)))
      wait(FEEDBACK_MS.wrong - 1)
      expect(screen.getByRole('status')).toHaveTextContent(`✗ It was ${first.number}`)
      wait(1)
      expect(screen.getByRole('img', { name: SYMBOLS[second.symbol] })).toBeInTheDocument()
    })

    it('counts answers on the progress bar and only right ones as correct', () => {
      start()
      getToRecall(rounds[0])
      const [first, second] = rounds[0].questions
      expect(progress()).toHaveAttribute('aria-valuemax', String(QUESTION_COUNT))
      expect(progress()).toHaveAttribute('aria-valuenow', '0')

      click(String(wrongNumber(first.number)))
      expect(progress()).toHaveAttribute('aria-valuenow', '1')
      expect(screen.getByText('0 correct')).toBeInTheDocument()
      wait(FEEDBACK_MS.wrong)

      click(String(second.number))
      expect(progress()).toHaveAttribute('aria-valuenow', '2')
      expect(screen.getByText('1 correct')).toBeInTheDocument()
    })
  })

  describe('keyboard edge cases', () => {
    it('ignores number keys while studying and during the odd-or-even task', () => {
      start()
      for (const n of DIGITS) press(String(n))
      expect(pairList()).toBeInTheDocument()

      press('Enter')
      for (const n of DIGITS) press(String(n))
      expect(screen.getByText(ODD_EVEN_PROMPT)).toBeInTheDocument()

      answerOddEven(rounds[0])
      expect(progress()).toHaveAttribute('aria-valuenow', '0')
    })

    it('ignores Enter during the odd-or-even task', () => {
      start()
      press('Enter')
      press('Enter')
      // Enter didn't answer anything, so after two of the three answers the task is still on.
      const [a, b] = rounds[0].distractors
      click(isOdd(a) ? /^Odd/ : /^Even/)
      click(isOdd(b) ? /^Odd/ : /^Even/)
      expect(screen.getByText(ODD_EVEN_PROMPT)).toBeInTheDocument()
    })

    it('ignores O and E during recall', () => {
      start()
      getToRecall(rounds[0])
      press('o')
      press('e')
      expect(screen.getByRole('status')).toBeEmptyDOMElement()
      expect(progress()).toHaveAttribute('aria-valuenow', '0')
    })

    it('ignores the 0 key, since no symbol stands for 0', () => {
      start()
      getToRecall(rounds[0])
      press('0')
      expect(screen.getByRole('status')).toBeEmptyDOMElement()
      expect(progress()).toHaveAttribute('aria-valuenow', '0')
    })

    it('ignores keys held with Ctrl, Cmd or Alt, and repeats from a held key', () => {
      start()
      press('Enter', { ctrlKey: true })
      expect(pairList()).toBeInTheDocument()
      press('Enter')
      answerOddEven(rounds[0])

      const key = String(rounds[0].questions[0].number)
      press(key, { ctrlKey: true })
      press(key, { metaKey: true })
      press(key, { altKey: true })
      press(key, { repeat: true })
      expect(progress()).toHaveAttribute('aria-valuenow', '0')

      press(key)
      expect(screen.getByRole('status')).toHaveTextContent('✓ Correct')
    })
  })

  describe('clock and penalties', () => {
    it('does not time studying or the odd-or-even task', () => {
      start()
      wait(3000)
      expect(timer()).toHaveAccessibleName('Time 0:00')
      click('I’ve got them')
      wait(5000)
      expect(timer()).toHaveAccessibleName('Time 0:00')
    })

    it('runs the clock while a symbol waits for an answer', () => {
      start()
      getToRecall(rounds[0])
      wait(5000)
      expect(timer()).toHaveAccessibleName('Time 0:05')
    })

    it('stops the clock while the mark is showing', () => {
      start()
      getToRecall(rounds[0])
      wait(2600)
      click(String(rounds[0].questions[0].number))
      // A running clock would pass 3 seconds here.
      wait(FEEDBACK_MS.right - 1)
      expect(timer()).toHaveAccessibleName('Time 0:02')
    })

    it('adds 3 seconds for each wrong answer', () => {
      start()
      getToRecall(rounds[0])
      const [first, second] = rounds[0].questions
      wait(2000)
      click(String(wrongNumber(first.number)))
      expect(timer()).toHaveAccessibleName(`Time 0:0${2 + MISTAKE_PENALTY_SECONDS}`)
      expect(timer()).toHaveTextContent(`+${MISTAKE_PENALTY_SECONDS}s`)

      wait(FEEDBACK_MS.wrong)
      click(String(wrongNumber(second.number)))
      expect(timer()).toHaveAccessibleName(`Time 0:0${2 + 2 * MISTAKE_PENALTY_SECONDS}`)
    })
  })

  describe('scoring and finishing', () => {
    it('saves a perfect game with exact times and points', () => {
      const { actions } = start()
      playAll({ thinkMs: 1000 })
      wait(FINISH_MS)

      expect(actions.recordResult).toHaveBeenCalledOnce()
      const result = savedResult(actions)
      expect(result).toMatchObject({
        gameId: 'symbols',
        highlight: `${QUESTION_COUNT}/${QUESTION_COUNT}`,
        durationSec: QUESTION_COUNT,
        points: symbolsPoints({ seconds: QUESTION_COUNT }),
        playedAt: TODAY,
      })
      expect(result.points).toBe(1182)
      expect(result.stats).toEqual([`${QUESTION_COUNT} of ${QUESTION_COUNT} remembered`, '1.00s per answer', '0:18', 'No mistakes'])
      expect(result.details).toEqual({
        correct: QUESTION_COUNT,
        wrong: 0,
        rounds: 4,
        maxPairs: 6,
        avgResponseMs: 1000,
        oddEvenRight: 12,
      })
    })

    it('saves a game with every symbol wrong at the lowest finished score', () => {
      const { actions } = start()
      playAll({ thinkMs: 3000, wrongAt: Array.from({ length: QUESTION_COUNT }, (_, i) => i) })
      wait(FINISH_MS)

      const result = savedResult(actions)
      const penalty = QUESTION_COUNT * MISTAKE_PENALTY_SECONDS
      expect(result.durationSec).toBe(3 * QUESTION_COUNT + penalty)
      expect(result.points).toBe(750)
      expect(result.highlight).toBe(`0/${QUESTION_COUNT}`)
      expect(result.stats).toEqual([`0 of ${QUESTION_COUNT} remembered`, '3.00s per answer', '1:48', '18 wrong answers'])
      expect(result.details).toMatchObject({ correct: 0, wrong: QUESTION_COUNT })
    })

    it('counts wrong odd-or-even answers in the result without costing points', () => {
      const { actions } = start()
      playAll({ thinkMs: 1000, oddEvenWrong: true })
      wait(FINISH_MS)

      const result = savedResult(actions)
      expect(result.details).toMatchObject({ oddEvenRight: 0, wrong: 0 })
      expect(result.durationSec).toBe(QUESTION_COUNT)
      expect(result.points).toBe(symbolsPoints({ seconds: QUESTION_COUNT }))
    })

    it('waits a moment on the last answer before saving', () => {
      const { actions } = start()
      playAll()
      expect(screen.getByRole('status')).toHaveTextContent('✓ Correct')
      wait(FINISH_MS - 1)
      expect(actions.recordResult).not.toHaveBeenCalled()
      wait(1)
      expect(actions.recordResult).toHaveBeenCalledOnce()
    })

    it('goes to the results page after saving', () => {
      startWithRoutes()
      playAll()
      wait(FINISH_MS)
      expect(screen.getByText('Results page')).toBeInTheDocument()
    })

    it('ignores answers after the last symbol and saves only once', () => {
      const { actions } = start()
      playAll()
      for (const n of DIGITS) {
        press(String(n))
        click(String(n))
      }
      expect(progress()).toHaveAttribute('aria-valuenow', String(QUESTION_COUNT))
      wait(FINISH_MS * 3)
      expect(actions.recordResult).toHaveBeenCalledOnce()
    })
  })

  describe('daily and practice rounds', () => {
    it('deals the daily pairs for the day when Symbols is one of the daily games', () => {
      start(createGuestState(DAILY_DAY))
      expect(screen.getByText('Game 1 of 5 · Symbols')).toBeInTheDocument()
      expect(shownPairs()).toEqual(expectedPairs(createRounds(`symbols:${DAILY_DAY}`)[0]))
    })

    it('deals fresh practice pairs based on how many games have been played', () => {
      start({ ...createGuestState(TODAY), gamesPlayed: 3 })
      expect(screen.getAllByText('Practice · Symbols').length).toBeGreaterThan(0)
      expect(shownPairs()).toEqual(expectedPairs(createRounds(`symbols:${TODAY}:3`)[0]))
    })

    it('switches to practice once the daily game is done', () => {
      const state = { ...createGuestState(DAILY_DAY), todayResults: { symbols: makeResult('symbols') }, gamesPlayed: 1 }
      start(state)
      expect(screen.getAllByText('Practice · Symbols').length).toBeGreaterThan(0)
      expect(shownPairs()).toEqual(expectedPairs(createRounds(`symbols:${DAILY_DAY}:1`)[0]))
    })
  })
  
  it('shows the first three pairs to study', () => {
    start()
    const pairs = within(screen.getByRole('list', { name: 'Pairs to remember' })).getAllByRole('listitem')
    expect(pairs).toHaveLength(3)
    rounds[0].pairs.forEach((p, i) => {
      expect(within(pairs[i]).getByRole('img', { name: SYMBOLS[p.symbol] })).toBeInTheDocument()
      expect(pairs[i]).toHaveTextContent(String(p.number))
    })
    expect(screen.getByText('Round 1 of 4 · 3 pairs')).toBeInTheDocument()
    expect(screen.getAllByText(/of 3 · Symbols/).length).toBeGreaterThan(0)
  })

  it('hides the pairs behind five quick questions, then asks for each symbol', () => {
    start()
    click('I’ve got them')
    expect(screen.queryByRole('list', { name: 'Pairs to remember' })).not.toBeInTheDocument()

    expect(rounds[0].quick).toHaveLength(QUICK_PER_ROUND)
    for (const q of rounds[0].quick) {
      expect(screen.getByTestId('symbols-distractor')).toHaveTextContent(String(q.n))
      expect(screen.getByText(quickPrompt(q))).toBeInTheDocument()
      const [left, right] = quickChoices(q)
      expect(screen.getByRole('button', { name: left })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: right })).toBeInTheDocument()
      answerQuick(q)
    }
    expect(screen.getByText('Which number went with this symbol?')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: SYMBOLS[rounds[0].questions[0].symbol] })).toBeInTheDocument()
  })

  it('adds a time penalty for a wrong quick answer, but not a right one', () => {
    start()
    click('I’ve got them')
    answerQuick(rounds[0].quick[0])
    expect(screen.getByRole('timer')).not.toHaveTextContent(`+${MISTAKE_PENALTY_SECONDS}s`)
    answerQuick(rounds[0].quick[1], { right: false })
    expect(screen.getByRole('timer')).toHaveTextContent(`+${MISTAKE_PENALTY_SECONDS}s`)
  })

  it('takes the left and right arrow keys for the quick questions', () => {
    start()
    click('I’ve got them')
    for (const q of rounds[0].quick) fireEvent.keyDown(window, { key: isLeftAnswer(q) ? 'ArrowLeft' : 'ArrowRight' })
    expect(screen.getByText('Which number went with this symbol?')).toBeInTheDocument()
    expect(screen.getByRole('timer')).not.toHaveTextContent(`+${MISTAKE_PENALTY_SECONDS}s`)
  })

  it('moves on from studying by itself once the time is up', () => {
    start()
    act(() => vi.advanceTimersByTime(3 * STUDY_MS_PER_PAIR))
    expect(screen.getByTestId('symbols-distractor')).toBeInTheDocument()
  })

  it('marks a right and a wrong number, with a time penalty for the wrong one', () => {
    start()
    getToRecall(rounds[0])
    const [first, second] = rounds[0].questions

    click(String(first.number))
    expect(screen.getByRole('status')).toHaveTextContent('✓ Correct')
    act(() => vi.advanceTimersByTime(1000))

    click(String(wrongNumber(second.number)))
    expect(screen.getByRole('status')).toHaveTextContent(`✗ It was ${second.number}`)
    expect(screen.getByRole('timer')).toHaveTextContent(`+${MISTAKE_PENALTY_SECONDS}s`)
  })

  it('takes the number keys during recall', () => {
    start()
    getToRecall(rounds[0])
    fireEvent.keyDown(window, { key: String(rounds[0].questions[0].number) })
    expect(screen.getByRole('status')).toHaveTextContent('✓ Correct')
  })

  it('adds a pair for the next round', () => {
    start()
    getToRecall(rounds[0])
    for (const q of rounds[0].questions) recall(q.number)
    expect(screen.getByText('Round 2 of 4 · 4 pairs')).toBeInTheDocument()
    expect(within(screen.getByRole('list', { name: 'Pairs to remember' })).getAllByRole('listitem')).toHaveLength(4)
  })

  it('saves accuracy, response time and points once every symbol is answered', () => {
    const { actions } = start()
    let asked = 0
    for (const [i, round] of rounds.entries()) {
      getToRecall(round, i === 1 ? [2] : [])
      for (const q of round.questions) recall(asked++ === 4 ? wrongNumber(q.number) : q.number)
    }

    expect(actions.recordResult).toHaveBeenCalledTimes(1)
    const result = vi.mocked(actions.recordResult).mock.calls[0][0]
    expect(result).toMatchObject({ gameId: 'symbols', highlight: `${QUESTION_COUNT - 1}/${QUESTION_COUNT}` })
    expect(result.stats[0]).toBe(`${QUESTION_COUNT - 1} of ${QUESTION_COUNT} remembered`)
    expect(result.stats[1]).toMatch(/^\d+\.\d\ds per answer$/)
    expect(result.stats).toContain('1 wrong answer')
    expect(result.stats).toContain('1 wrong quick answer')
    expect(result.stats).not.toContain('No mistakes')
    const quickAsked = rounds.length * QUICK_PER_ROUND
    expect(result.details).toMatchObject({
      correct: QUESTION_COUNT - 1,
      wrong: 1,
      rounds: 4,
      maxPairs: 6,
      quickRight: quickAsked - 1,
      quickWrong: 1,
    })
    expect(result.details?.avgResponseMs).toBeGreaterThanOrEqual(0)
    // durationSec includes both penalties; symbolsPoints adds them itself.
    const clockSeconds = result.durationSec - 2 * MISTAKE_PENALTY_SECONDS
    expect(result.points).toBe(symbolsPoints({ seconds: clockSeconds, wrongAnswers: 1, wrongQuick: 1 }))
    expect(result.points).toBeLessThan(symbolsPoints({ seconds: clockSeconds, wrongAnswers: 1 }))
  })
})
