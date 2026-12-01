import { describe, expect, it } from 'vitest'
import { brightnessGap, changeCandidates, resolveColor } from './color.ts'
import { COLOR_NAMES, LEVELS, MIN_BRIGHTNESS_GAP, MIN_UNCHANGED_SHAPES, radiusRange, SCENE, shadeCount, type Level } from './config.ts'
import { createPuzzle, differenceAt, scoreFor, shadeDifferenceCount, shapesForScene } from './puzzle.ts'

const levelNumbers = LEVELS.map((_, i) => i + 1)
const seeds = Array.from({ length: 50 }, (_, i) => `seed-${i}`)

describe('createPuzzle', () => {
  it('builds the same puzzle from the same seed and level', () => {
    expect(createPuzzle('abc')).toEqual(createPuzzle('abc'))
    for (const level of levelNumbers) expect(createPuzzle('abc', level)).toEqual(createPuzzle('abc', level))
  })

  it('starts at level 1 and builds a different puzzle for each level', () => {
    expect(createPuzzle('abc')).toEqual(createPuzzle('abc', 1))
    const puzzles = levelNumbers.map((level) => createPuzzle('abc', level))
    for (let i = 1; i < puzzles.length; i++) expect(puzzles[i]).not.toEqual(puzzles[i - 1])
  })

  it('keeps the level within the levels there are', () => {
    expect(createPuzzle('abc', 0).level).toBe(1)
    expect(createPuzzle('abc', -3).level).toBe(1)
    expect(createPuzzle('abc', LEVELS.length + 5).level).toBe(LEVELS.length)
    expect(createPuzzle('abc', LEVELS.length + 5)).toEqual(createPuzzle('abc', LEVELS.length))
  })

  describe.each(levelNumbers)('at level %i', (levelNumber) => {
    const level = LEVELS[levelNumber - 1]
    const puzzles = seeds.map((seed) => createPuzzle(seed, levelNumber))

    it('has the level’s number of differences, and enough shapes that stay the same', () => {
      for (const pzl of puzzles) {
        expect(pzl.level).toBe(levelNumber)
        expect(pzl.differences.size).toBe(level.differences)
        expect(pzl.shapes.length).toBeGreaterThanOrEqual(level.differences + MIN_UNCHANGED_SHAPES)
        expect(pzl.shapes.length).toBeLessThanOrEqual(level.cols * level.rows)
      }
    })

    it('keeps every shape inside the scene, at a size the level allows', () => {
      const { min, max } = radiusRange(level)
      for (const pzl of puzzles) {
        pzl.shapes.forEach((s, i) => {
          expect(s.id).toBe(i)
          expect(s.r).toBeGreaterThanOrEqual(min)
          expect(s.r).toBeLessThanOrEqual(max)
          expect(s.x - s.r).toBeGreaterThanOrEqual(0)
          expect(s.y - s.r).toBeGreaterThanOrEqual(0)
          expect(s.x + s.r).toBeLessThanOrEqual(pzl.width)
          expect(s.y + s.r).toBeLessThanOrEqual(pzl.height)
          expect(s.color.shade).toBeUndefined()
        })
      }
    })

    it('changes each difference to another color, or to a shade of the same one', () => {
      for (const pzl of puzzles) {
        expect(shadeDifferenceCount(pzl)).toBe(shadeCount(level))
        for (const [id, color] of pzl.differences) {
          const original = pzl.shapes[id].color
          if (color.shade) {
            expect(color).toEqual({ name: original.name, shade: level.shadeAmount })
          } else {
            expect(color.shade).toBeUndefined()
            expect(color.name).not.toBe(original.name)
          }
        }
      }
    })

    it('gives every difference a hint area that holds the whole shape inside the scene', () => {
      for (const pzl of puzzles) {
        expect([...pzl.hintAreas.keys()].sort()).toEqual([...pzl.differences.keys()].sort())
        for (const [id, area] of pzl.hintAreas) {
          const s = pzl.shapes[id]
          expect(area.width).toBe(pzl.width * SCENE.hintFraction)
          expect(area.height).toBe(pzl.height * SCENE.hintFraction)
          expect(area.x).toBeGreaterThanOrEqual(0)
          expect(area.y).toBeGreaterThanOrEqual(0)
          expect(area.x + area.width).toBeLessThanOrEqual(pzl.width)
          expect(area.y + area.height).toBeLessThanOrEqual(pzl.height)
          expect(s.x - s.r).toBeGreaterThanOrEqual(area.x)
          expect(s.y - s.r).toBeGreaterThanOrEqual(area.y)
          expect(s.x + s.r).toBeLessThanOrEqual(area.x + area.width)
          expect(s.y + s.r).toBeLessThanOrEqual(area.y + area.height)
        }
      }
    })

    it('rarely puts the difference in the middle of its hint area', () => {
      const areas = puzzles.flatMap((pzl) => [...pzl.hintAreas].map(([id, area]) => ({ s: pzl.shapes[id], area })))
      const centered = areas.filter(
        ({ s, area }) => Math.abs(area.x + area.width / 2 - s.x) < 5 && Math.abs(area.y + area.height / 2 - s.y) < 5,
      )
      expect(centered.length).toBeLessThan(areas.length * 0.05)
    })
  })

  it('builds from a custom list of levels', () => {
    // Every cell is needed to fit one difference and the unchanged shapes, so none is left empty.
    const levels: Level[] = [
      { cols: 2, rows: 2, emptyChance: 0.99, differences: 1, shadeShare: 1, shadeAmount: 0.5 },
    ]
    for (const seed of seeds) {
      const pzl = createPuzzle(seed, 1, levels)
      expect(pzl.shapes).toHaveLength(4)
      expect([...pzl.differences.values()]).toEqual([{ name: expect.any(String), shade: 0.5 }])
    }
  })

  it('refuses a level that could not be finished', () => {
    const invisible: Level = { cols: 5, rows: 4, emptyChance: 0.1, differences: 5, shadeShare: 1, shadeAmount: 0 }
    expect(() => createPuzzle('abc', 1, [invisible])).toThrow(/level 1 is invalid/)
    const crowded: Level = { cols: 2, rows: 2, emptyChance: 0, differences: 3, shadeShare: 0, shadeAmount: 0 }
    expect(() => createPuzzle('abc', 1, [crowded])).toThrow(/room for 6 shapes/)
  })
})

describe('shapesForScene', () => {
  it('leaves scene A as it is and changes only the differences in scene B', () => {
    const pzl = createPuzzle('abc', 3)
    expect(shapesForScene(pzl, 'a')).toBe(pzl.shapes)
    const b = shapesForScene(pzl, 'b')
    b.forEach((s, i) => {
      const original = pzl.shapes[i]
      expect({ ...s, color: original.color }).toEqual(original)
      expect(s.color).toEqual(pzl.differences.get(s.id) ?? original.color)
    })
  })
})

describe('differenceAt', () => {
  it('finds a tap on a difference, and ignores the one that have been found already', () => {
    const pzl = createPuzzle('abc')
    const [id] = pzl.differences.keys()
    const { x, y } = pzl.shapes[id]
    expect(differenceAt(pzl, x, y, [])).toBe(id)
    expect(differenceAt(pzl, x, y, [id])).toBeNull()
  })

  it('ignores taps on shapes that are the same in both scenes', () => {
    const pzl = createPuzzle('abc', 5)
    const same = pzl.shapes.filter((s) => !pzl.differences.has(s.id))
    expect(same.length).toBeGreaterThan(0)
    for (const s of same) expect(differenceAt(pzl, s.x, s.y, [])).toBeNull()
  })
})

describe('scoreFor', () => {
  it('gives the time bonus under 90 seconds and never goes under the base', () => {
    expect(scoreFor(60)).toBe(930)
    expect(scoreFor(90)).toBe(750)
    expect(scoreFor(300)).toBe(750)
  })
})

describe('color changes for colorblind players', () => {
  it('differ in brightness by the minimum gap, for every level and many seeds', () => {
    const manySeeds = Array.from({ length: 300 }, (_, i) => `gap-${i}`)
    let checked = 0
    for (const level of levelNumbers) {
      for (const seed of manySeeds) {
        const pzl = createPuzzle(seed, level)
        for (const [id, color] of pzl.differences) {
          if (color.shade) continue
          expect(brightnessGap(pzl.shapes[id].color.name, color.name)).toBeGreaterThanOrEqual(MIN_BRIGHTNESS_GAP)
          checked++
        }
      }
    }
    expect(checked).toBeGreaterThan(1000)
  })

  it('swaps only between colors that look clearly different in both themes', () => {
    const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const dist = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]))
    for (const from of COLOR_NAMES) {
      const found = changeCandidates(from, COLOR_NAMES, MIN_BRIGHTNESS_GAP)
      expect(found.length).toBeGreaterThan(0)
      for (const to of found) {
        for (const theme of ['light', 'dark'] as const) {
          expect(dist(resolveColor({ name: from }, theme), resolveColor({ name: to }, theme)), `${from} to ${to}`).toBeGreaterThanOrEqual(60)
        }
      }
    }
  })
})
