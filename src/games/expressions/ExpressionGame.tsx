import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import TaskHeader from '../../components/TaskHeader.tsx'
import { formatDuration, plural } from '../../lib/format.ts'
import { MISTAKE_PENALTY_SECONDS, numbersPoints } from '../../lib/scoring.ts'
import { useAppState } from '../../state/context.ts'
import ExitLink from '../ExitLink.tsx'
import GameTimer, { type Penalty } from '../GameTimer.tsx'
import { EXPRESSION_EQUALITY, gameHeading } from '../heading.ts'
import { createRounds, formatExpression, ROUND_COUNT, summarize, type Answer } from './expressions.ts'
import '../game.css'
import './ExpressionGame.css'

const CHOICES = ['equal', 'notequal'] as const
type Choice = (typeof CHOICES)[number]
const LABELS: Record<Choice, string> = { equal: 'Equal', notequal: 'Not Equal' }

const FEEDBACK_MS = { right: 450, wrong: 900 }
const FINISH_MS = 900

function choiceForKey(key: string): Choice | undefined {
  const k = key.toLowerCase()
  if (k === 'e' || k === '1') return 'equal'
  if (k === 'n' || k === '2') return 'notequal'
  return undefined
}

interface Feedback {
  choice: Choice
  correct: boolean
}

export default function ExpressionGame() {
  const { state, actions } = useAppState()
  const navigate = useNavigate()

  const [setup] = useState(() => {
    const heading = gameHeading(state, 'numbers', EXPRESSION_EQUALITY)
    // Everyone gets the same daily rounds; practice rounds get fresh ones each time.
    const seed = heading.daily ? `expressions:${state.today}` : `expressions:${state.today}:${state.gamesPlayed}`
    return { heading, rounds: createRounds(seed) }
  })
  const { heading, rounds } = setup

  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [penaltySeconds, setPenaltySeconds] = useState(0)
  const [penalty, setPenalty] = useState<Penalty | null>(null)
  const [finalClock, setFinalClock] = useState<number | null>(null)
  const startedAt = useRef(0)
  const shownAt = useRef(0)
  const nextKey = useRef(0)

  const finished = finalClock !== null
  const round = rounds[index]

  useEffect(() => {
    startedAt.current = performance.now()
  }, [])

  useEffect(() => {
    if (finished) return
    const id = setInterval(() => setElapsed((performance.now() - startedAt.current) / 1000), 250)
    return () => clearInterval(id)
  }, [finished])

  useEffect(() => {
    shownAt.current = performance.now()
  }, [index])

  useEffect(() => {
    if (!feedback || finished) return
    const timeout = setTimeout(
      () => {
        setFeedback(null)
        setIndex((i) => i + 1)
      },
      feedback.correct ? FEEDBACK_MS.right : FEEDBACK_MS.wrong,
    )
    return () => clearTimeout(timeout)
  }, [feedback, finished])

  useEffect(() => {
    if (finalClock === null) return
    const timeout = setTimeout(() => {
      const { correct, wrong, averageMs } = summarize(answers)
      const seconds = Math.round(finalClock + penaltySeconds)
      actions.recordResult({
        gameId: 'numbers',
        points: numbersPoints({ seconds: Math.round(finalClock), wrongEntries: wrong }),
        durationSec: seconds,
        stats: [
          `${correct} of ${ROUND_COUNT} correct`,
          `${(averageMs / 1000).toFixed(2)}s per answer`,
          formatDuration(seconds),
          wrong > 0 ? plural(wrong, 'wrong answer') : 'No mistakes',
        ],
        highlight: `${correct}/${ROUND_COUNT}`,
        details: { correct, wrong, rounds: ROUND_COUNT, avgResponseMs: averageMs },
        playedAt: state.today,
      })
      navigate('/results')
    }, FINISH_MS)
    return () => clearTimeout(timeout)
  }, [finalClock, answers, penaltySeconds, actions, navigate, state.today])

  const choose = (choice: Choice) => {
    if (feedback || finished) return
    const now = performance.now()
    const isEqual = choice === 'equal'
    const correct = isEqual === round.equal
    setAnswers((a) => [...a, { correct, ms: Math.round(now - shownAt.current) }])
    setFeedback({ choice, correct })
    if (!correct) {
      setPenaltySeconds((p) => p + MISTAKE_PENALTY_SECONDS)
      setPenalty({ key: nextKey.current++, seconds: MISTAKE_PENALTY_SECONDS })
    }
    if (index === rounds.length - 1) setFinalClock((now - startedAt.current) / 1000)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      const c = choiceForKey(e.key)
      if (c) choose(c)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const answered = answers.length
  const correctSoFar = answers.filter((a) => a.correct).length

  return (
    <div className="game">
      <TaskHeader
        left={<ExitLink />}
        title={
          <>
            <span className="long">{heading.long}</span>
            <span className="short">{heading.short}</span>
          </>
        }
        right={<GameTimer seconds={(finalClock ?? elapsed) + penaltySeconds} penalty={penalty} />}
      />

      <main className="game-body expression-game">
        <div className="expression-status">
          <span>
            Round {index + 1} of {ROUND_COUNT}
          </span>
          <div
            className="expression-progress"
            role="progressbar"
            aria-label="Rounds answered"
            aria-valuemin={0}
            aria-valuemax={ROUND_COUNT}
            aria-valuenow={answered}
          >
            <span style={{ width: `${(answered / ROUND_COUNT) * 100}%` }} />
          </div>
          <span>{correctSoFar} correct</span>
        </div>

        <p className="expression-prompt">
          Are these two expressions <b>equal</b>?
        </p>

        <div
          className={`expression-card${feedback ? (feedback.correct ? ' is-right' : ' is-wrong') : ''}`}
          data-testid="expression-card"
        >
          <div key={index} className="expression-pair">
            <span className="expression-side">{formatExpression(round.left)}</span>
            <span className="expression-vs">?</span>
            <span className="expression-side">{formatExpression(round.right)}</span>
          </div>
          <output className="expression-feedback" aria-live="polite">
            {feedback && (feedback.correct ? '✓ Correct' : `✗ Wrong — ${round.equal ? 'they are equal' : 'they are not equal'}`)}
          </output>
        </div>

        <div className={`expression-choices${feedback ? ' has-feedback' : ''}`} role="group" aria-label="Your answer">
          {CHOICES.map((choice) => {
            const classes = ['expression-choice', `choice-${choice}`]
            let mark = ''
            if (feedback) {
              const isCorrectAnswer = (choice === 'equal') === round.equal
              if (feedback.choice === choice && feedback.correct) {
                classes.push('is-chosen')
                mark = '✓'
              } else if (feedback.choice === choice && !feedback.correct) {
                classes.push('is-chosen')
                mark = '✗'
              } else if (isCorrectAnswer) {
                classes.push('is-answer')
                mark = '✓'
              }
            }
            return (
              <button
                key={choice}
                type="button"
                className={classes.join(' ')}
                onClick={() => choose(choice)}
                aria-keyshortcuts={choice === 'equal' ? 'E' : 'N'}
              >
                {mark && (
                  <span className="expression-mark" aria-hidden="true">
                    {mark}
                  </span>
                )}
                {LABELS[choice]}
                <kbd aria-hidden="true">{choice === 'equal' ? 'E' : 'N'}</kbd>
              </button>
            )
          })}
        </div>
      </main>
    </div>
  )
}
