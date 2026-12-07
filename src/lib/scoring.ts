// Points for every game on one scale: a finished round is worth 750, plus up to 540 for speed,
// so a perfect fast round is about 1,290 whichever game it was. Mistakes and hints cost seconds.

export const HINT_PENALTY_SECONDS = 5
export const MISTAKE_PENALTY_SECONDS = 3

const FINISHED_POINTS = 750
const PAR_SECONDS = 90
const POINTS_PER_SECOND = 6

interface Round {
  /** Time on the clock, before penalties. */
  seconds: number
  hints?: number
}

/** The seconds that mistakes and hints add to a round. */
export function penaltySeconds({ mistakes = 0, hints = 0 }: { mistakes?: number; hints?: number }): number {
  return mistakes * MISTAKE_PENALTY_SECONDS + hints * HINT_PENALTY_SECONDS
}

function points(round: Round & { mistakes?: number }): number {
  const total = round.seconds + penaltySeconds(round)
  return FINISHED_POINTS + Math.max(0, Math.round((PAR_SECONDS - total) * POINTS_PER_SECOND))
}

/** Spot the difference: every difference found, wrong taps are the mistakes. */
export function colorsPoints({ seconds, wrongTaps = 0, hints = 0 }: Round & { wrongTaps?: number }): number {
  return points({ seconds, mistakes: wrongTaps, hints })
}

/** Memory match: every pair matched, pairs that did not match are the mistakes. */
export function memoryPoints({ seconds, wrongPairs = 0, hints = 0 }: Round & { wrongPairs?: number }): number {
  return points({ seconds, mistakes: wrongPairs, hints })
}

/** A game that ran out of time: a share of the finished points for the part that was done, and no speed points. */
export function unfinishedPoints(fractionDone: number): number {
  return Math.round(FINISHED_POINTS * Math.min(1, Math.max(0, fractionDone)))
}

/** Number grid:every cell filled, wrong entries are the mistakes. */
export function numbersPoints({ seconds, wrongEntries = 0, hints = 0 }: Round & { wrongEntries?: number }): number {
  return points({ seconds, mistakes: wrongEntries, hints })
}

/** Color Word: every round answered, wrong answers are the mistakes. */
export function colorWordPoints({ seconds, wrongAnswers = 0 }: Round & { wrongAnswers?: number }): number {
  return points({ seconds, mistakes: wrongAnswers })
}

/**
 * Symbol Recall: every symbol asked, wrong numbers and wrong quick answers are the mistakes.
 * `seconds` is the time spent answering symbols only; studying and the quick questions aren't timed.
 */
export function symbolsPoints({
  seconds,
  wrongAnswers = 0,
  wrongQuick = 0,
}: Round & { wrongAnswers?: number; wrongQuick?: number }): number {
  return points({ seconds, mistakes: wrongAnswers + wrongQuick })
}
