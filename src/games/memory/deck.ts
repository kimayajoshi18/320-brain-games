import { createRandom } from '../../lib/random.ts'

export const SYMBOLS = ['★', '♦', '♣', '♠', '♥', '▲', '●', '■']
/** Seconds before the game ends, finished or not. */
export const TIME_LIMIT = 120
/** How a game's levels are laid out. Every round's card count is generated from this. */
export interface LevelConfig {
  /** How many rounds to play. */
  rounds: number
  /** Pairs in the first round. */
  startPairs: number
  /** Each round has this many times the previous round's pairs (rounded up, always at least one more). */
  growth: number
}

/** 5 rounds that grow from 2 pairs to 8. */
export const DEFAULT_LEVELS: LevelConfig = { rounds: 5, startPairs: 2, growth: 1.4 }

/** The most pairs a round can hold: each needs its own symbol. */
export const MAX_PAIRS = SYMBOLS.length

/** Pairs in each round, generated from the config and kept within the symbols available. */
export function pairSchedule(config: LevelConfig = DEFAULT_LEVELS): number[] {
  const pairs: number[] = []
  let size = Math.max(1, config.startPairs)
  for (let i = 0; i < Math.max(1, config.rounds); i++) {
    const count = Math.min(MAX_PAIRS, Math.max(1, Math.ceil(size - 1e-9)))
    pairs.push(pairs.length && count <= pairs[pairs.length - 1] ? Math.min(MAX_PAIRS, pairs[pairs.length - 1] + 1) : count)
    size *= config.growth
  }
  return pairs
}

/** Cards in each round (two per pair). */
export const cardSchedule = (config: LevelConfig = DEFAULT_LEVELS) => pairSchedule(config).map((p) => p * 2)

/** Cards in each round; finishing the last one finishes the game. */
export const ROUND_CARDS = cardSchedule()
export const LAST_ROUND = ROUND_CARDS.length
/** Pairs across every round (2 + 3 + 4 + 6 + 8 by default). */
export const TOTAL_PAIRS = ROUND_CARDS.reduce((sum, cards) => sum + cards / 2, 0)

export interface Card {
  /** Cards that match share a symbol; ids are unique within a round. */
  id: number
  symbol: string
}

export function cardCountForRound(round: number, config: LevelConfig = DEFAULT_LEVELS): number {
  const cards = cardSchedule(config)
  return cards[Math.min(Math.max(round, 1), cards.length) - 1]
}

export function columnsForCount(count: number): number {
  if (count <= 4) return 2
  if (count <= 6) return 3
  return 4
}

/**
 * Seed for a round. The day's first game deals the same cards to everyone; practice games also
 * use the play count, so each one is different.
 */
export const deckSeed = (today: string, gamesPlayed: number, round: number, daily = false) =>
  daily ? `memory:${today}:${round}` : `memory:${today}:${gamesPlayed}:${round}`

/** A shuffled deck for a round: each symbol appears on exactly two cards. */
export function createDeck(round: number, seed: string, config: LevelConfig = DEFAULT_LEVELS): Card[] {
  const pairs = cardCountForRound(round, config) / 2
  const rand = createRandom(seed)
  const chosen = rand.shuffle(SYMBOLS).slice(0, pairs)
  const cards = chosen.flatMap((symbol, i) => [
    { id: i * 2, symbol },
    { id: i * 2 + 1, symbol },
  ])
  return rand.shuffle(cards)
}
