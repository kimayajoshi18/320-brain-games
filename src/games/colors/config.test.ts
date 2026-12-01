import { describe, expect, it } from 'vitest'
import { BACKGROUND, LEVELS, levelForPlays, levelProblems, PALETTE, PLAYS_PER_LEVEL, radiusRange, shadeCount, type Level } from './config.ts'
import { SHAPE_KIND_NAMES } from './shapes.ts'

const level = (changes: Partial<Level>): Level => ({ ...LEVELS[0], ...changes })

describe('LEVELS', () => {
  it('can all be built', () => {
    LEVELS.forEach((l) => expect(levelProblems(l)).toEqual([]))
  })

  it('starts with the original game: a 5 × 4 grid, five color changes and no shades', () => {
    expect(LEVELS[0]).toMatchObject({ cols: 5, rows: 4, emptyChance: 0.12, differences: 5, shadeShare: 0 })
    expect(radiusRange(LEVELS[0])).toEqual({ min: 15, max: 25 })
  })

  it('never gets easier from one level to the next', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      const [before, after] = [LEVELS[i - 1], LEVELS[i]]
      expect(after.cols * after.rows).toBeGreaterThanOrEqual(before.cols * before.rows)
      expect(after.differences).toBeGreaterThanOrEqual(before.differences)
      expect(shadeCount(after)).toBeGreaterThanOrEqual(shadeCount(before))
      if (shadeCount(before) > 0) expect(after.shadeAmount).toBeLessThanOrEqual(before.shadeAmount)
    }
  })
})

describe('levelForPlays', () => {
  it(`moves up a level every ${PLAYS_PER_LEVEL} rounds and stops at the last level`, () => {
    expect(levelForPlays(0)).toBe(1)
    expect(levelForPlays(PLAYS_PER_LEVEL - 1)).toBe(1)
    expect(levelForPlays(PLAYS_PER_LEVEL)).toBe(2)
    expect(levelForPlays(PLAYS_PER_LEVEL * 2)).toBe(3)
    expect(levelForPlays(PLAYS_PER_LEVEL * (LEVELS.length - 1))).toBe(LEVELS.length)
    expect(levelForPlays(10_000)).toBe(LEVELS.length)
    expect(levelForPlays(-1)).toBe(1)
  })

  it('stops at the last of a custom list of levels', () => {
    expect(levelForPlays(10_000, [LEVELS[0], LEVELS[1]])).toBe(2)
  })
})

describe('levelProblems', () => {
  it('catches a grid with no room for the differences and the shapes that stay the same', () => {
    expect(levelProblems(level({ cols: 2, rows: 3, differences: 4 }))).toEqual(['the grid needs room for 7 shapes'])
  })

  it('catches a grid too dense to draw shapes in', () => {
    expect(levelProblems(level({ cols: 40, rows: 30, differences: 5 }))).toEqual([
      'the grid is too dense for shapes to fit in their cells',
    ])
  })

  it('catches shades that would look the same as the original color', () => {
    expect(levelProblems(level({ shadeShare: 0.5, shadeAmount: 0 }))).toEqual([
      'shadeAmount must be in (0, 1] when there are shades',
    ])
  })

  it('catches settings out of range', () => {
    expect(levelProblems(level({ emptyChance: 1 }))).toEqual(['emptyChance must be in [0, 1)'])
    expect(levelProblems(level({ shadeShare: 1.5, shadeAmount: 0.3 }))).toEqual(['shadeShare must be in [0, 1]'])
    expect(levelProblems(level({ differences: 0 }))).toEqual(['differences must be a whole number of at least 1'])
    expect(levelProblems(level({ cols: 4.5 }))).toContain('cols and rows must be whole numbers of at least 1')
  })
})

describe('PALETTE', () => {
  it('has at least two colors, each with a unique name and a #rrggbb value for both themes', () => {
    expect(PALETTE.length).toBeGreaterThanOrEqual(2)
    expect(new Set(PALETTE.map((c) => c.name)).size).toBe(PALETTE.length)
    for (const c of PALETTE) {
      expect(c.light).toMatch(/^#[0-9a-f]{6}$/)
      expect(c.dark).toMatch(/^#[0-9a-f]{6}$/)
    }
  })
})

describe('PALETTE for colorblind players', () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)]
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
  }

  it('has eight colors', () => {
    expect(PALETTE).toHaveLength(8)
  })

  it('stands out from the background in both themes', () => {
    for (const c of PALETTE) {
      expect(contrast(c.light, BACKGROUND.light), c.name).toBeGreaterThanOrEqual(2.9)
      expect(contrast(c.dark, BACKGROUND.dark), c.name).toBeGreaterThanOrEqual(3.5)
    }
  })
})

describe('SHAPE_KIND_NAMES', () => {
  it('keeps the original order, so a seed picks the same shapes it always has', () => {
    expect(SHAPE_KIND_NAMES).toEqual(['circle', 'square', 'triangle', 'diamond'])
  })
})
