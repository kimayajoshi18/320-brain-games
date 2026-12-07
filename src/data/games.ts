import type { DayKey } from '../lib/date.ts'

export type GameId = 'memory' | 'numbers' | 'colors' | 'colorword' | 'symbols'

/** The three top-level categories shown on the home screen; each has a hub with sub-games. */
export type CategoryId = 'memory' | 'numbers' | 'colors'

export const CATEGORY_IDS: CategoryId[] = ['memory', 'numbers', 'colors']

/** Maps every GameId to the category it belongs to (sub-games map to their parent). */
export const CATEGORY_OF: Record<GameId, CategoryId> = {
  memory: 'memory',
  symbols: 'memory',
  numbers: 'numbers',
  colors: 'colors',
  colorword: 'colors',
}

export interface GameInfo {
  id: GameId
  /** Short name used on tiles, chips and tables: "Memory". */
  name: string
  /** Title shown in headers. The same as `name`, so each game has one name everywhere. */
  title: string
  /** What the game trains, used in onboarding. */
  trains: string
  /** "Why this helps" blurb on the results screen. */
  why: string
  /** Whether the game has a real implementation yet (only Colors is designed). */
  playable: boolean
  /**
   * First day the game is part of the daily set. Days before it were complete without it, so
   * adding a game doesn't break anyone's streak. Must match games.daily_from in the database.
   */
  dailyFrom?: DayKey
}

/** The day Color Word joined the daily games (supabase/color_word.sql uses the same date). */
export const COLORWORD_DAILY_FROM: DayKey = '2026-11-21'

/** The day Symbol Recall joined the daily games. */
export const SYMBOLS_DAILY_FROM: DayKey = '2026-11-28'

export const GAMES: Record<GameId, GameInfo> = {
  memory: {
    id: 'memory',
    name: 'Memory',
    title: 'Memory',
    trains: 'Remembering things',
    why: 'Matching games give your memory a workout. A review of randomized trials found small gains in nonverbal memory after computerized training in healthy older adults, though the effect is modest. (Lampit et al., 2014, PLOS Medicine)',
    playable: true,
  },
  numbers: {
    id: 'numbers',
    name: 'Numbers',
    title: 'Numbers',
    trains: 'Thinking with numbers',
    why: 'Mental arithmetic leans on working memory, because you keep numbers in mind and update them as you solve. This game gives that skill daily practice. (Han, Yang, Lin & Yen, 2016, Frontiers in Psychology)',
    playable: true,
  },
  colors: {
    id: 'colors',
    name: 'Colors',
    title: 'Colors',
    trains: 'Noticing details',
    why: 'Practice makes visual search faster. In a five-day study, people got quicker at spotting a target, and brain recordings showed they were directing their attention to it sooner and more strongly. (Clark et al., 2015, Journal of Neuroscience)',
    playable: true,
  },
  colorword: {
    id: 'colorword',
    name: 'Color Word',
    title: 'Color Word',
    trains: 'Staying focused',
    why: 'Naming the ink color while ignoring the word means holding back the habit of reading. That slowdown on mismatched words is the Stroop effect, one of the most studied results in attention research. (Stroop, 1935, Journal of Experimental Psychology; MacLeod, 1991, Psychological Bulletin)',
    playable: true,
    dailyFrom: COLORWORD_DAILY_FROM,
  },
  symbols: {
    id: 'symbols',
    name: 'Symbols',
    title: 'Symbols',
    trains: 'Holding things in mind',
    why: 'Keeping new pairs in mind through a distraction is the hard part of short-term memory. In a classic study, recall dropped sharply within 18 seconds once people were kept from rehearsing. (Peterson & Peterson, 1959, Journal of Experimental Psychology)',
    playable: true,
    dailyFrom: SYMBOLS_DAILY_FROM,
  },
}

export const GAME_IDS: GameId[] = ['memory', 'numbers', 'colors', 'colorword', 'symbols']

/** The categories that make up the daily set. Finishing one sub-game in each adds the day to the streak. */
export function dailyGames(_day: DayKey): CategoryId[] {
  return [...CATEGORY_IDS]
}

/** The route that launches a specific game (sub-games include their hub prefix). */
export const PLAY_ROUTE: Record<GameId, string> = {
  memory: '/play/memory/match',
  symbols: '/play/memory/symbols',
  numbers: '/play/numbers/grid',
  colors: '/play/colors/spot',
  colorword: '/play/colors/word',
}

export function isGameId(value: string | undefined): value is GameId {
  return (GAME_IDS as (string | undefined)[]).includes(value)
}

export function isCategoryId(value: string | undefined): value is CategoryId {
  return (CATEGORY_IDS as (string | undefined)[]).includes(value)
}
