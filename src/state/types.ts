import type { GameId } from '../data/games.ts'
import type { SurveyAnswers } from '../data/survey.ts'
import type { DayKey } from '../lib/date.ts'

export type PlayTime = 'commute' | 'morning' | 'evening' | 'whenever'

export interface GameResult {
  gameId: GameId
  points: number
  durationSec: number
  /** Game-specific stats shown as chips on the results screen, e.g. "14 moves". */
  stats: string[]
  /** How this result reads in the high-score table, e.g. "1,240", "2:04" or "5/5". */
  highlight: string
  playedAt: DayKey
  /**
   * Game-specific numbers kept for history, saved in game_sessions.details next to `stats` and
   * `highlight`. Color & Word: correct, wrong, rounds, avgResponseMs. Memory: moves, wrongPairs, pairs, rounds (cleared).
   * Numbers: blanks, wrongEntries, hints. Colors: level, differences, shades.
   */
  details?: Record<string, number>
  /** Hints used and the seconds they added to the time. The points already include the penalty. */
  hintsUsed?: number
  hintPenalty?: number
  /** Unique id for this play, saved as game_sessions.client_session_id. Added when the result is recorded. */
  id?: string
  /** When the game finished (ISO time), saved as game_sessions.played_at. Added when the result is recorded. */
  finishedAt?: string
}

export interface Onboarding {
  complete: boolean
  /** Games the player wants to work on; these go first in the daily games. */
  focus: GameId[]
  when: PlayTime | null
  /** Answers to the other survey questions (see data/survey.ts). */
  answers?: SurveyAnswers
}

export interface Profile {
  name: string
  /** Daily reminder time, e.g. "8:00am", or null for none. */
  reminder: string | null
}

export type Account = { kind: 'guest' } | { kind: 'google'; profile: Profile; /** Supabase auth user id. Absent for the demo account. */ userId?: string }

export interface LastResult {
  result: GameResult
  newBest: boolean
  /** True when this play counted toward today's games (first play of the day). */
  daily: boolean
}

export interface AppState {
  account: Account
  onboarding: Onboarding
  /** The calendar day the `todayResults` belong to. */
  today: DayKey
  /** Daily results for `today`; only the first play of each game counts. */
  todayResults: Partial<Record<GameId, GameResult>>
  /** Every day the player finished all the daily games. Drives the streak and learning path. */
  completedDays: DayKey[]
  bestStreak: number
  /** Up to three highest-scoring results per game. */
  topScores: Record<GameId, GameResult[]>
  gamesPlayed: number
  /** Games finished, per game. Optional because state saved before it was added doesn't have it. */
  playsByGame?: Partial<Record<GameId, number>>
  lastResult: LastResult | null
  /** Names of the achievements the database says this signed-in player has earned (a cache; absent until first loaded). */
  earnedAchievements?: string[]
}
