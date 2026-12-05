// Testing how a profile row from Supabase becomes app state
import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({ row: null as Record<string, unknown> | null }))

vi.mock('./supabase.ts', () => {
  const builder: Record<string, unknown> = {
    maybeSingle: async () => ({ data: db.row, error: null }),
    update: () => builder,
    then: (resolve: (v: unknown) => void) => resolve({ error: null }),
  }
  for (const m of ['select', 'eq']) builder[m] = () => builder
  return { supabase: { from: () => builder } }
})

import { fetchProfile } from './profiles.ts'

beforeEach(() => {
  db.row = null
})

describe('fetchProfile', () => {
  it('reads the name, reminder and survey answers', async () => {
    db.row = {
      display_name: 'Ada',
      reminder: '8:00am',
      goals: ['memory', 'nonsense'],
      play_time: 'morning',
      survey: { answers: { forget: ['often'], focus: ['memory'] } },
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }
    expect(await fetchProfile('u1')).toEqual({
      profile: { name: 'Ada', reminder: '8:00am' },
      onboarding: { complete: true, focus: ['memory'], when: 'morning', answers: { forget: ['often'] } },
    })
  })

  it('still loads a profile whose goals column is empty', async () => {
    db.row = { display_name: 'Ada', reminder: null, goals: null, play_time: null, survey: { answers: {} }, timezone: 'UTC' }
    const remote = await fetchProfile('u1')
    expect(remote?.onboarding?.focus).toEqual([])
  })

  it('has no survey for a player who never took it', async () => {
    db.row = { display_name: 'Ada', reminder: null, goals: [], play_time: null, survey: null, timezone: 'UTC' }
    expect((await fetchProfile('u1'))?.onboarding).toBeNull()
  })
})
