// Everything that shapes a Spot the Difference puzzle: the scene, the colors, and the difficulty levels.
// The puzzle generator (puzzle.ts) and the scene (Scene.tsx) read from here, so tuning the game
// means editing this file.

/** The scene's size in scene units, how far around a shape a tap still counts, and the hint box size. */
export const SCENE = {
  width: 400,
  height: 300,
  /** Extra distance around a shape that still counts as tapping it. */
  tapSlack: 12,
  /** A hint box's width and height as a share of the scene's. */
  hintFraction: 0.5,
}

/** A color with a value for each theme. */
export interface ThemedColor {
  light: string
  dark: string
}

export const BACKGROUND: ThemedColor = { light: '#f4f1ea', dark: '#262420' }

/**
 * The shape colors, from the Okabe-Ito set that stays distinct for most kinds of color blindness.
 * Black is a grey here, since black has no usable value on the dark theme. Each color has a
 * light-theme and a dark-theme value that both keep their contrast with BACKGROUND.
 */
export const PALETTE = [
  { name: 'grey', light: '#767676', dark: '#c4c4c4' },
  { name: 'orange', light: '#b36b00', dark: '#f0a020' },
  { name: 'sky blue', light: '#2a85b8', dark: '#6cc0f0' },
  { name: 'green', light: '#00694d', dark: '#2a9d78' },
  { name: 'yellow', light: '#968a00', dark: '#f0e442' },
  { name: 'blue', light: '#0a4f8a', dark: '#3d82d0' },
  { name: 'vermillion', light: '#a8400a', dark: '#e0561a' },
  { name: 'purple', light: '#8f3f7b', dark: '#d28ec0' },
] as const satisfies readonly (ThemedColor & { name: string })[]

export type ColorName = (typeof PALETTE)[number]['name']

export const COLOR_NAMES: readonly ColorName[] = PALETTE.map((c) => c.name)

/** One difficulty level. */
export interface Level {
  /** Shapes sit on a cols × rows grid, one per cell at most. */
  cols: number
  rows: number
  /** Chance that a grid cell is left empty, so the scene doesn't look like a spreadsheet. */
  emptyChance: number
  /** How many shapes look different in scene B. */
  differences: number
  /** Share of the differences that are a shade of the same color rather than a different color (0–1). */
  shadeShare: number
  /** How far a shade moves toward white or black (0–1). Smaller is harder to spot. */
  shadeAmount: number
}

/** Levels from easiest to hardest. Level 1 is the original game. */
export const LEVELS: readonly Level[] = [
  { cols: 5, rows: 4, emptyChance: 0.12, differences: 5, shadeShare: 0, shadeAmount: 0 },
  { cols: 5, rows: 4, emptyChance: 0.12, differences: 5, shadeShare: 0.2, shadeAmount: 0.35 },
  { cols: 6, rows: 4, emptyChance: 0.12, differences: 6, shadeShare: 0.5, shadeAmount: 0.3 },
  { cols: 6, rows: 5, emptyChance: 0.12, differences: 7, shadeShare: 0.7, shadeAmount: 0.25 },
  { cols: 7, rows: 5, emptyChance: 0.12, differences: 8, shadeShare: 1, shadeAmount: 0.2 },
]

/**
 * A color change must differ in perceived brightness (0–1, see brightness() in color.ts) by at
 * least this much in both themes, so it can be told apart without seeing hue.
 */
export const MIN_BRIGHTNESS_GAP = 0.12

/** Colors rounds a player finishes before moving up a level. */
export const PLAYS_PER_LEVEL = 3

/** Space kept between a shape and the edge of its grid cell, in scene units. */
export const SHAPE_MARGIN = 4

/** Every puzzle has at least this many shapes that are the same in both scenes. */
export const MIN_UNCHANGED_SHAPES = 3

/** The level (1-based) for a player who has finished `plays` Colors rounds. */
export function levelForPlays(plays: number, levels: readonly Level[] = LEVELS): number {
  const level = Math.floor(Math.max(0, plays) / PLAYS_PER_LEVEL) + 1
  return Math.min(level, levels.length)
}

/** Shape sizes for a level: half a shape's size, from min to max, in whole scene units. */
export function radiusRange(level: Level): { min: number; max: number } {
  const cell = Math.min(SCENE.width / level.cols, SCENE.height / level.rows)
  const max = Math.floor(cell / 3)
  return { min: Math.round(max * 0.6), max }
}

/** The number of differences that are shades, the rest being color changes. */
export function shadeCount(level: Level): number {
  return Math.round(level.differences * level.shadeShare)
}

/** What is wrong with a level, if anything. An empty list means it can always be built. */
export function levelProblems(level: Level): string[] {
  const problems: string[] = []
  const { min, max } = radiusRange(level)
  if (!Number.isInteger(level.cols) || !Number.isInteger(level.rows) || level.cols < 1 || level.rows < 1) {
    problems.push('cols and rows must be whole numbers of at least 1')
  }
  if (!Number.isInteger(level.differences) || level.differences < 1) {
    problems.push('differences must be a whole number of at least 1')
  }
  if (level.differences + MIN_UNCHANGED_SHAPES > level.cols * level.rows) {
    problems.push(`the grid needs room for ${level.differences + MIN_UNCHANGED_SHAPES} shapes`)
  }
  if (level.emptyChance < 0 || level.emptyChance >= 1) problems.push('emptyChance must be in [0, 1)')
  if (level.shadeShare < 0 || level.shadeShare > 1) problems.push('shadeShare must be in [0, 1]')
  if (shadeCount(level) > 0 && (level.shadeAmount <= 0 || level.shadeAmount > 1)) {
    problems.push('shadeAmount must be in (0, 1] when there are shades')
  }
  const cell = Math.min(SCENE.width / level.cols, SCENE.height / level.rows)
  if (min < 1 || min > max || cell / 2 - max - SHAPE_MARGIN < 0) {
    problems.push('the grid is too dense for shapes to fit in their cells')
  }
  return problems
}
