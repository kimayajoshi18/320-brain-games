import type { User } from '@supabase/supabase-js'
import { useEffect, useMemo, useReducer, useRef, useState, type Dispatch, type ReactNode } from 'react'
import { createDemoAccount } from '../data/mock.ts'
import { fetchEarnedAchievements } from '../lib/achievements.ts'
import { todayKey } from '../lib/date.ts'
import { displayNameFor, fetchProfile, saveOnboarding, saveProfile } from '../lib/profiles.ts'
import { fetchProgress, flushPending, queueResults, stamp } from '../lib/sessions.ts'
import { supabase } from '../lib/supabase.ts'
import { AppStateContext, type AppActions } from './context.ts'
import * as store from './store.ts'
import type { AppState, GameResult, Onboarding, Profile } from './types.ts'

// Sign-in is real Google auth through Supabase when VITE_SUPABASE_* is set; otherwise it is the
// demo sign-in. With Supabase, the profile and survey answers live in the `profiles` table
// (lib/profiles.ts) and every finished game in `game_sessions` (lib/sessions.ts); localStorage
// keeps a per-user copy so the app opens instantly. Guest progress only lives for the browser tab:
// "progress isn't saved until they sign in".
const ACCOUNT_KEY = 'puzzlr:account'
const SIGNED_IN_KEY = 'puzzlr:signed-in'
const GUEST_KEY = 'puzzlr:guest'
/** How long to wait to hear whether someone is signed in before showing the app anyway. */
const AUTH_WAIT_MS = 8000

function read(storage: Storage, key: string): AppState | null {
  try {
    const raw = storage.getItem(key)
    return raw ? store.withDefaults(JSON.parse(raw) as AppState, todayKey()) : null
  } catch {
    return null
  }
}

function write(storage: Storage, key: string, value: unknown) {
  try {
    storage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value))
  } catch {
    // Storage can be full or blocked (private mode); the app still works in memory.
  }
}

/** Where a signed-in player's saved progress lives. Real users each get their own entry. */
function accountKey(userId?: string): string {
  return userId ? `${ACCOUNT_KEY}:${userId}` : ACCOUNT_KEY
}

/** Saved progress for a Supabase user, or a fresh account if this is their first sign-in. */
function accountForUser(user: User, today: string): AppState {
  const saved = read(localStorage, accountKey(user.id))
  if (saved) return saved
  return {
    ...store.createGuestState(today),
    account: { kind: 'google', userId: user.id, profile: { name: displayNameFor(user), reminder: null } },
  }
}

function loadInitialState(): AppState {
  const today = todayKey()
  // With Supabase, the session decides who is signed in; AppStateProvider restores the account once it knows.
  const signedIn = !supabase && localStorage.getItem(SIGNED_IN_KEY) === '1'
  const saved = signedIn ? read(localStorage, ACCOUNT_KEY) : read(sessionStorage, GUEST_KEY)
  return store.rollToDay(saved ?? store.createGuestState(today), today)
}

type Action =
  | { type: 'newDay'; today: string }
  | { type: 'replace'; state: AppState }
  | { type: 'signIn'; account: AppState }
  | { type: 'authUser'; user: User }
  | { type: 'profileLoaded'; userId: string; profile: Profile; onboarding: Onboarding | null }
  | { type: 'progressLoaded'; userId: string; results: GameResult[]; longestStreak: number }
  | { type: 'achievementsLoaded'; userId: string; names: string[] }
  | { type: 'completeOnboarding'; answers: Parameters<AppActions['completeOnboarding']>[0] }
  | { type: 'recordResult'; result: Parameters<AppActions['recordResult']>[0] }
  | { type: 'updateProfile'; changes: Parameters<AppActions['updateProfile']>[0] }

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'newDay':
      return store.rollToDay(state, action.today)
    case 'replace':
      return action.state
    case 'signIn':
      return state.account.kind === 'google' ? state : store.mergeGuestIntoAccount(action.account, state)
    case 'authUser': {
      if (state.account.kind === 'google' && state.account.userId === action.user.id) return state
      const account = accountForUser(action.user, todayKey())
      // A guest's progress is carried over; a different signed-in user is replaced outright.
      return state.account.kind === 'guest' ? store.mergeGuestIntoAccount(account, state) : account
    }
    case 'profileLoaded':
      if (state.account.kind !== 'google' || state.account.userId !== action.userId) return state
      return {
        ...state,
        account: { ...state.account, profile: action.profile },
        onboarding: action.onboarding ?? state.onboarding,
      }
    case 'progressLoaded':
      if (state.account.kind !== 'google' || state.account.userId !== action.userId) return state
      return store.rebuildFromResults(state, action.results, action.longestStreak)
    case 'achievementsLoaded':
      if (state.account.kind !== 'google' || state.account.userId !== action.userId) return state
      return { ...state, earnedAchievements: action.names }
    case 'completeOnboarding':
      return store.completeOnboarding(state, action.answers)
    case 'recordResult':
      return store.recordResult(state, action.result)
    case 'updateProfile':
      return store.updateProfile(state, action.changes)
  }
}

/** The Supabase user whose `profiles` row should be kept in step with this state, if any. */
function remoteUserId(state: AppState): string | undefined {
  return supabase && state.account.kind === 'google' ? state.account.userId : undefined
}

interface GuestProgress {
  answers: Onboarding | null
  results: GameResult[]
}

/**
 * Brings in the player's saved profile and games once Supabase says who they are. Survey answers
 * given as a guest just before signing in are newer than the account's, so they are saved over it,
 * and the guest's games are uploaded to the account.
 */
async function loadAccount(user: User, guest: GuestProgress, dispatch: Dispatch<Action>) {
  const remote = await fetchProfile(user.id)
  if (remote) {
    let { profile, onboarding } = remote
    if (guest.answers) {
      const reminder = guest.answers.when ? store.reminderFor(guest.answers.when) : profile.reminder
      profile = { ...profile, reminder }
      onboarding = guest.answers
      await saveOnboarding(user.id, guest.answers, reminder)
    }
    dispatch({ type: 'profileLoaded', userId: user.id, profile, onboarding })
  }

  if (guest.results.length) queueResults(user.id, guest.results)
  const unsaved = await flushPending(user.id)
  await refreshAchievements(user.id, dispatch)
  const saved = await fetchProgress(user.id)
  if (saved) {
    // Games that couldn't be uploaded yet still count on this device.
    const savedIds = new Set(saved.results.map((r) => r.id))
    const results = [...saved.results, ...unsaved.filter((r) => !savedIds.has(r.id))]
    dispatch({ type: 'progressLoaded', userId: user.id, results, longestStreak: saved.longestStreak })
  }
}

/** Loads the earned achievements; on failure the cached ones stay. */
async function refreshAchievements(userId: string, dispatch: Dispatch<Action>) {
  const earned = await fetchEarnedAchievements()
  if (earned) dispatch({ type: 'achievementsLoaded', userId, names: earned.map((a) => a.name) })
}

export default function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState)
  const latest = useRef(state)
  // With Supabase we must wait to hear whether a session exists (and load its profile) before
  // showing any screen, or a returning player would be sent to onboarding.
  const [authReady, setAuthReady] = useState(!supabase)
  const profileLoadedFor = useRef<string | null>(null)

  // Persist after every change.
  useEffect(() => {
    latest.current = state
    if (state.account.kind === 'google') {
      write(localStorage, accountKey(state.account.userId), state)
      if (!supabase) write(localStorage, SIGNED_IN_KEY, '1')
    } else {
      write(sessionStorage, GUEST_KEY, state)
    }
  }, [state])

  // Follow the Supabase session: signing in (including coming back from Google), reloads and sign-out.
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Keep this callback synchronous; Supabase can deadlock if it awaits other auth calls in here.
      const user = session?.user
      if (user) {
        const before = latest.current
        dispatch({ type: 'authUser', user })
        sessionStorage.removeItem(GUEST_KEY) // The guest's progress is now part of the account.
        // Token refreshes also land here; only load the profile once per user.
        if (profileLoadedFor.current !== user.id) {
          profileLoadedFor.current = user.id
          const wasGuest = before.account.kind === 'guest'
          const guest: GuestProgress = {
            answers: wasGuest && store.hasSurveyAnswers(before.onboarding) ? before.onboarding : null,
            results: wasGuest ? Object.values(before.todayResults) : [],
          }
          setTimeout(
            () =>
              void loadAccount(user, guest, dispatch)
                .catch((error) => console.error('Could not load the account:', (error as Error).message))
                .finally(() => setAuthReady(true)),
            0,
          )
        }
      } else {
        profileLoadedFor.current = null
        if (event === 'SIGNED_OUT') dispatch({ type: 'replace', state: store.createGuestState(todayKey()) })
        if (event === 'INITIAL_SESSION') setAuthReady(true)
      }
    })
    // If Supabase never answers (a stalled connection), open the app as a guest rather than a blank page.
    const giveUp = setTimeout(() => setAuthReady(true), AUTH_WAIT_MS)
    return () => {
      clearTimeout(giveUp)
      data.subscription.unsubscribe()
    }
  }, [])

  // Start a fresh set of daily games when the app is reopened on a new day.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') dispatch({ type: 'newDay', today: todayKey() })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  const actions = useMemo<AppActions>(
    () => ({
      completeOnboarding: (answers) => {
        dispatch({ type: 'completeOnboarding', answers })
        const userId = remoteUserId(latest.current)
        if (userId) void saveOnboarding(userId, answers, answers.when ? store.reminderFor(answers.when) : undefined)
      },
      recordResult: (result) => {
        const recorded = stamp(result)
        // A tab left open past midnight must count the game on the day it finished.
        dispatch({ type: 'newDay', today: recorded.playedAt })
        dispatch({ type: 'recordResult', result: recorded })
        const userId = remoteUserId(latest.current)
        if (userId) {
          queueResults(userId, [recorded])
          // The database awards achievements when a session is inserted, so look again once one has uploaded.
          void flushPending(userId).then((left) => {
            if (!left.some((r) => r.id === recorded.id)) void refreshAchievements(userId, dispatch)
          })
        }
      },
      updateProfile: (changes) => {
        dispatch({ type: 'updateProfile', changes })
        const userId = remoteUserId(latest.current)
        if (userId) void saveProfile(userId, changes)
      },
      signIn: async () => {
        if (supabase) {
          // Let the pending guest state (e.g. onboarding answers) reach sessionStorage before we leave the page.
          await new Promise((resolve) => setTimeout(resolve, 0))
          write(sessionStorage, GUEST_KEY, latest.current)
          const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: window.location.origin },
          })
          if (error) console.error('Google sign-in failed:', error.message)
          return null
        }
        const account = read(localStorage, ACCOUNT_KEY) ?? createDemoAccount(todayKey())
        sessionStorage.removeItem(GUEST_KEY)
        dispatch({ type: 'signIn', account })
        return { onboarded: account.onboarding.complete || latest.current.onboarding.complete }
      },
      signOut: () => {
        if (supabase) {
          void supabase.auth.signOut() // The SIGNED_OUT event above resets the app to a guest.
          return
        }
        localStorage.removeItem(SIGNED_IN_KEY)
        dispatch({ type: 'replace', state: store.createGuestState(todayKey()) })
      },
    }),
    [],
  )

  const value = useMemo(() => ({ state, actions }), [state, actions])
  if (!authReady) return null
  return <AppStateContext value={value}>{children}</AppStateContext>
}
