import { CATEGORY_OF, GAMES, type GameId } from '../data/games.ts'
import { categoryDone, dailyCount, dailyDoneCount, dailyOrder } from '../state/store.ts'
import type { AppState, GameResult } from '../state/types.ts'

export const NUMBER_GRID = 'Number Grid'
export const EXPRESSION_EQUALITY = 'Expression Equality'

/** The Numbers game a result came from, if it can tell: Number Grid or Expression Equality. */
export function variantName(result: GameResult): string | undefined {
  if (result.gameId !== 'numbers' || !result.details) return undefined
  if ('rounds' in result.details) return EXPRESSION_EQUALITY
  if ('blanks' in result.details) return NUMBER_GRID
  return undefined
}

/**
 * Title for the game header: "Game 3 of 5 · Colors", or "Practice · Colors" once played today.
 * `variant` names the part of a game being played, e.g. "Number Grid" inside Numbers.
 */
export function gameHeading(state: AppState, id: GameId, variant?: string) {
  const game = GAMES[id]
  const named = variant ? `${game.name} · ${variant}` : game.name
  const category = CATEGORY_OF[id]
  if (categoryDone(state, category) || !dailyOrder(state).includes(category)) {
    return { daily: false, long: `Practice · ${named}`, short: `Practice · ${variant ?? game.name}` }
  }
  const n = dailyDoneCount(state) + 1
  const of = dailyCount(state)
  return { daily: true, long: `Game ${n} of ${of} · ${named}`, short: `${n} of ${of} · ${variant ?? game.name}` }
}
