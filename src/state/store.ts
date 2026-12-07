import { CATEGORY_IDS, CATEGORY_OF, dailyGames, GAME_IDS, type CategoryId, type GameId } from '../data/games.ts'
import { struggleScore } from '../data/survey.ts'
import { addDays, weekdayIndex, type DayKey } from '../lib/date.ts'
import type { AppState, GameResult, Onboarding, PlayTime, Profile } from './types.ts'

const REMINDERS: Record<PlayTime, string | null> = {
  commute: '8:00am',
  morning: '8:00am',
  evening: '7:00pm',
  whenever: null,
}

/** Default daily reminder for when the player said they usually play. */
export function reminderFor(when: PlayTime): string | null {
  return REMINDERS[when]
}

export function createGuestState(today: DayKey): AppState {
  return {
    account: { kind: 'guest' },
    onboarding: { complete: false, focus: [], when: null, answers: {} },
    today,
    todayResults: {},
    completedDays: [],
    bestStreak: 0,
    topScores: { memory: [], numbers: [], colors: [], colorword: [], symbols: [] },
    gamesPlayed: 0,
    playsByGame: {},
    lastResult: null,
  }
}

/** Fills in anything a state saved by an older version of the app lacks, such as a game added since. */
export function withDefaults(saved: AppState, today: DayKey): AppState {
  const base = createGuestState(today)
  return {
    ...base,
    ...saved,
    onboarding: { ...base.onboarding, ...saved.onboarding },
    topScores: { ...base.topScores, ...saved.topScores },
  }
}

/** Moves the state onto a new calendar day, clearing yesterday's games. */
export function rollToDay(state: AppState, today: DayKey): AppState {
  if (state.today === today) return state
  return { ...state, today, todayResults: {} }
}

export function recordResult(state: AppState, result: GameResult): AppState {
  const category = CATEGORY_OF[result.gameId]
  // A game counts toward the day the first time its category is played.
  const daily = !categoryDone(state, category) && dailyGames(state.today).includes(category)
  const previous = state.topScores[result.gameId] ?? []
  const newBest = previous.length === 0 || result.points > previous[0].points
  const topScores = {
    ...state.topScores,
    [result.gameId]: [...previous, result].sort((a, b) => b.points - a.points).slice(0, 3),
  }

  let { todayResults, completedDays, bestStreak } = state
  if (daily) {
    todayResults = { ...todayResults, [result.gameId]: result }
    const allDone = dailyGames(state.today).every((cat) => categoryDoneIn(todayResults, cat))
    if (allDone && !completedDays.includes(state.today)) {
      completedDays = [...completedDays, state.today]
      bestStreak = Math.max(bestStreak, streakEndingAt(completedDays, state.today))
    }
  }

  return {
    ...state,
    todayResults,
    completedDays,
    bestStreak,
    topScores,
    gamesPlayed: state.gamesPlayed + 1,
    playsByGame: { ...state.playsByGame, [result.gameId]: timesPlayed(state, result.gameId) + 1 },
    lastResult: { result, newBest, daily },
  }
}

export function completeOnboarding(state: AppState, answers: Omit<Onboarding, 'complete'>): AppState {
  const next = { ...state, onboarding: { ...answers, complete: true } }
  return answers.when ? updateProfile(next, { reminder: reminderFor(answers.when) }) : next
}

/** True when the survey was answered rather than skipped. */
export function hasSurveyAnswers(onboarding: Onboarding): boolean {
  return (
    onboarding.complete &&
    (onboarding.when !== null || onboarding.focus.length > 0 || Object.keys(onboarding.answers ?? {}).length > 0)
  )
}

export function updateProfile(state: AppState, changes: Partial<Profile>): AppState {
  if (state.account.kind !== 'google') return state
  return { ...state, account: { ...state.account, profile: { ...state.account.profile, ...changes } } }
}

/**
 * Signs a guest in to an account, carrying over anything they did as a guest
 * so a first game isn't lost when they decide to keep their progress.
 */
export function mergeGuestIntoAccount(account: AppState, guest: AppState): AppState {
  let merged = rollToDay(account, guest.today)
  // Survey answers the guest just gave are newer than whatever the account has.
  // A guest who skipped the survey doesn't overwrite anything.
  const answers = guest.onboarding
  if (hasSurveyAnswers(answers)) {
    merged = completeOnboarding(merged, { focus: answers.focus, when: answers.when, answers: answers.answers })
  }
  for (const id of GAME_IDS) {
    const result = guest.todayResults[id]
    if (result) merged = recordResult(merged, result)
  }
  return { ...merged, lastResult: guest.lastResult ?? merged.lastResult }
}

/**
 * Rebuilds a player's progress from every game they have played (as loaded from the server),
 * by replaying them in order through the same rules as live play. Account, survey, achievements and the
 * results screen are kept from `state`.
 */
export function rebuildFromResults(state: AppState, results: GameResult[], longestStreak = 0): AppState {
  const ordered = [...results].sort((a, b) => (a.finishedAt ?? a.playedAt).localeCompare(b.finishedAt ?? b.playedAt))
  let rebuilt: AppState = {
    ...createGuestState(state.today),
    account: state.account,
    onboarding: state.onboarding,
    earnedAchievements: state.earnedAchievements,
  }
  for (const result of ordered) rebuilt = recordResult(rollToDay(rebuilt, result.playedAt), result)
  rebuilt = rollToDay(rebuilt, state.today)
  return { ...rebuilt, bestStreak: Math.max(rebuilt.bestStreak, longestStreak), lastResult: state.lastResult }
}

// ---------- Category helpers ----------

/** Game IDs that belong to a category. */
const CATEGORY_GAMES: Record<CategoryId, GameId[]> = {
  memory: ['memory', 'symbols'],
  numbers: ['numbers'],
  colors: ['colors', 'colorword'],
}

function categoryDoneIn(todayResults: Partial<Record<GameId, GameResult>>, cat: CategoryId): boolean {
  return CATEGORY_GAMES[cat].some((id) => todayResults[id])
}

export function categoryDone(state: AppState, cat: CategoryId): boolean {
  return categoryDoneIn(state.todayResults, cat)
}

// ---------- Selectors ----------

function streakEndingAt(days: DayKey[], end: DayKey): number {
  const set = new Set(days)
  let count = 0
  for (let day = end; set.has(day); day = addDays(day, -1)) count++
  return count
}

/** Consecutive completed days up to today (or yesterday, if today isn't finished yet). */
export function currentStreak(state: AppState): number {
  const set = new Set(state.completedDays)
  const end = set.has(state.today) ? state.today : addDays(state.today, -1)
  return streakEndingAt(state.completedDays, end)
}

/** Today's categories in play order: focus areas first, then the rest, most struggled-with first. */
export function dailyOrder(state: AppState): CategoryId[] {
  const cats = dailyGames(state.today)
  const focus = cats.filter((id) => state.onboarding.focus.includes(id))
  const answers = state.onboarding.answers ?? {}
  const rest = cats.filter((id) => !focus.includes(id))
  return [...focus, ...rest.sort((a, b) => struggleScore(answers, b) - struggleScore(answers, a))]
}

export function nextDailyGame(state: AppState): CategoryId | null {
  return dailyOrder(state).find((id) => !categoryDone(state, id)) ?? null
}

export function dailyDoneCount(state: AppState): number {
  return dailyGames(state.today).filter((cat) => categoryDone(state, cat)).length
}

/** How many games make up today's set. */
export function dailyCount(state: AppState): number {
  return dailyGames(state.today).length
}

/** Monday-to-Sunday cells for the current week; true when that day's games were all finished. */
export function weekCells(state: AppState): boolean[] {
  const monday = addDays(state.today, -weekdayIndex(state.today))
  const set = new Set(state.completedDays)
  return Array.from({ length: 7 }, (_, i) => set.has(addDays(monday, i)))
}

/** How many times the player has finished a game. */
export function timesPlayed(state: AppState, gameId: GameId): number {
  return state.playsByGame?.[gameId] ?? 0
}

export function bestResult(state: AppState, gameId: GameId): GameResult | undefined {
  return state.topScores[gameId][0]
}

/** Highest points across all games, optionally only counting plays on or after `since`. */
export function bestPoints(state: AppState, since?: DayKey): number {
  const all = GAME_IDS.flatMap((id) => state.topScores[id])
  return all.filter((r) => !since || r.playedAt >= since).reduce((max, r) => Math.max(max, r.points), 0)
}
