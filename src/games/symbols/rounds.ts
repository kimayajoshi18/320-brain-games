import { createRandom } from '../../lib/random.ts'

// Symbol Recall: memorize a few symbol–number pairs, answer a few quick number questions so they
// can't be rehearsed, then say which number went with each symbol.

/** The symbols a round can use, with the names a screen reader says for them. */
export const SYMBOLS = {
  '★': 'star',
  '●': 'circle',
  '▲': 'triangle',
  '■': 'square',
  '◆': 'diamond',
  '♥': 'heart',
  '♣': 'club',
  '♠': 'spade',
  '☀': 'sun',
  '☂': 'umbrella',
  '♪': 'note',
  '✿': 'flower',
} as const
export type Glyph = keyof typeof SYMBOLS
const GLYPHS = Object.keys(SYMBOLS) as Glyph[]

/** The numbers a symbol can stand for. */
export const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const

/** How a game's levels are laid out. Everything about the rounds is generated from this. */
export interface LevelConfig {
  /** How many rounds to play. */
  rounds: number
  /** Pairs to memorize in the first round. */
  startPairs: number
  /** Pairs added each round after the first. */
  pairsStep: number
  /** Quick questions between studying and recalling, each of a different kind. */
  quickPerRound: number
}

/** Start with 3 pairs and add one each round, for 4 rounds. */
export const DEFAULT_LEVELS: LevelConfig = { rounds: 4, startPairs: 3, pairsStep: 1, quickPerRound: 5 }

/** The most pairs a round can hold: each needs its own symbol and its own number. */
export const MAX_PAIRS = Math.min(GLYPHS.length, DIGITS.length)

/** Pairs to memorize in each round, worked out from the config and kept within what the pools allow. */
export function pairSchedule(config: LevelConfig = DEFAULT_LEVELS): number[] {
  return Array.from({ length: Math.max(1, config.rounds) }, (_, i) =>
    Math.min(MAX_PAIRS, Math.max(1, config.startPairs + i * config.pairsStep)),
  )
}

/** Total recall questions in a game with this schedule (one per pair per round). */
export const questionCount = (schedule: readonly number[]) => schedule.reduce((sum, n) => sum + n, 0)

export const PAIRS_PER_ROUND = pairSchedule()
export const QUESTION_COUNT = questionCount(PAIRS_PER_ROUND)
/** Quick questions between studying and recalling, each of a different kind. */
export const QUICK_PER_ROUND = DEFAULT_LEVELS.quickPerRound

export interface Pair {
  symbol: Glyph
  number: number
}

/** The kinds of quick question. Each round uses QUICK_PER_ROUND different ones, in a new order. */
export const QUICK_KINDS = ['oddEven', 'prime', 'multiple', 'compare', 'square', 'digitSum'] as const
export type QuickKind = (typeof QUICK_KINDS)[number]

/** A two-digit number and a question about it, answered with one of two buttons. */
export interface QuickQuestion {
  kind: QuickKind
  n: number
  /** The divisor for 'multiple', the cutoff for 'compare' and 'digitSum'; 0 otherwise. */
  k: number
}

export interface Round {
  /** The pairs to study, in the order they are shown. */
  pairs: Pair[]
  /** The quick questions that keep the pairs from being rehearsed. */
  quick: QuickQuestion[]
  /** The same pairs in the order they are asked. */
  questions: Pair[]
}

const TWO_DIGIT = Array.from({ length: 90 }, (_, i) => i + 10)
const MULTIPLE_OF = [3, 4, 5]
const COMPARE_TO = [30, 40, 50, 60, 70]
const DIGIT_SUM_OVER = 10

export const isOdd = (n: number) => n % 2 === 1

export function isPrime(n: number): boolean {
  if (n < 2) return false
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false
  return true
}

export const isSquare = (n: number) => Number.isInteger(Math.sqrt(n))

export const digitSum = (n: number) =>
  String(n)
    .split('')
    .reduce((sum, d) => sum + Number(d), 0)

/** Whether the left-hand choice is the right answer: "Odd", "Prime", "Multiple of k" and so on. */
export function isLeftAnswer({ kind, n, k }: QuickQuestion): boolean {
  switch (kind) {
    case 'oddEven': return isOdd(n)
    case 'prime': return isPrime(n)
    case 'multiple': return n % k === 0
    case 'compare': return n > k
    case 'square': return isSquare(n)
    case 'digitSum': return digitSum(n) > k
  }
}

/** The question above the number. */
export function quickPrompt({ kind, k }: QuickQuestion): string {
  switch (kind) {
    case 'oddEven': return 'Odd or even?'
    case 'prime': return 'Prime or not?'
    case 'multiple': return `Is it a multiple of ${k}?`
    case 'compare': return `More or less than ${k}?`
    case 'square': return 'Is it a perfect square?'
    case 'digitSum': return `Do its digits add up to more than ${k}?`
  }
}

/** The two button labels, left then right. The left one is right when isLeftAnswer is true. */
export function quickChoices({ kind, k }: QuickQuestion): [string, string] {
  switch (kind) {
    case 'oddEven': return ['Odd', 'Even']
    case 'prime': return ['Prime', 'Not prime']
    case 'multiple': return [`Multiple of ${k}`, 'Not a multiple']
    case 'compare': return [`More than ${k}`, `Less than ${k}`]
    case 'square': return ['Square', 'Not square']
    case 'digitSum': return [`More than ${k}`, `${k} or less`]
  }
}

/**
 * A quick question whose answer is decided first and then a number picked to fit, so the rare
 * answers (prime, square) come up about as often as the common ones.
 */
function createQuick(rand: ReturnType<typeof createRandom>, kind: QuickKind): QuickQuestion {
  const k =
    kind === 'multiple' ? rand.pick(MULTIPLE_OF)
    : kind === 'compare' ? rand.pick(COMPARE_TO)
    : kind === 'digitSum' ? DIGIT_SUM_OVER
    : 0
  const left = rand.int(0, 1) === 1
  // 'compare' never shows its own cutoff, which would be neither more nor less.
  const fits = TWO_DIGIT.filter((n) => !(kind === 'compare' && n === k) && isLeftAnswer({ kind, n, k }) === left)
  return { kind, n: rand.pick(fits), k }
}

/**
 * The rounds for one game. Each round draws different symbols and different numbers, so no two
 * symbols in a round share a number, and asks them back in a new order.
 */
export function createRounds(seed: string, config: LevelConfig = DEFAULT_LEVELS): Round[] {
  const rand = createRandom(seed)
  return pairSchedule(config).map((count) => {
    const symbols = rand.shuffle(GLYPHS).slice(0, count)
    const numbers = rand.shuffle(DIGITS).slice(0, count)
    const pairs = symbols.map((symbol, i) => ({ symbol, number: numbers[i] }))
    const kinds = rand.shuffle(QUICK_KINDS).slice(0, Math.min(config.quickPerRound, QUICK_KINDS.length))
    return {
      pairs,
      quick: kinds.map((kind) => createQuick(rand, kind)),
      questions: rand.shuffle(pairs),
    }
  })
}

export interface Answer {
  correct: boolean
  /** Milliseconds from the symbol appearing to the answer. */
  ms: number
}

export interface Summary {
  correct: number
  wrong: number
  /** Mean response time in milliseconds, 0 when nothing was answered. */
  averageMs: number
  /** Total time spent answering, in seconds. */
  seconds: number
}

export function summarize(answers: Answer[]): Summary {
  const correct = answers.filter((a) => a.correct).length
  const totalMs = answers.reduce((sum, a) => sum + a.ms, 0)
  return {
    correct,
    wrong: answers.length - correct,
    averageMs: answers.length ? Math.round(totalMs / answers.length) : 0,
    seconds: totalMs / 1000,
  }
}
