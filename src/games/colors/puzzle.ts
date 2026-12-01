import { createRandom } from '../../lib/random.ts'
import { colorsPoints } from '../../lib/scoring.ts'
import { changeCandidates, type SceneColor } from './color.ts'
import {
  COLOR_NAMES,
  LEVELS,
  levelProblems,
  MIN_BRIGHTNESS_GAP,
  MIN_UNCHANGED_SHAPES,
  radiusRange,
  SCENE,
  shadeCount,
  SHAPE_MARGIN,
  type Level,
} from './config.ts'
import { SHAPE_KIND_NAMES, type ShapeKind } from './shapes.ts'

export type { ShapeKind } from './shapes.ts'

export interface Shape {
  id: number
  kind: ShapeKind
  x: number
  y: number
  /** Half the shape's size, in scene units. */
  r: number
  rotation: number
  color: SceneColor
}

/** A rectangle in scene units. */
export interface Area {
  x: number
  y: number
  width: number
  height: number
}

export interface Puzzle {
  /** The difficulty level (1-based) the puzzle was built for. */
  level: number
  width: number
  height: number
  /** Scene A. */
  shapes: Shape[]
  /** Shape id -> the color it has in scene B. Its size is the number of differences to find. */
  differences: Map<number, SceneColor>
  /** Difference id -> the area a hint highlights. It holds the whole shape, but not in the middle. */
  hintAreas: Map<number, Area>
}

/**
 * Builds a scene of shapes on a jittered grid, then changes the color of some of them for scene B:
 * either to another palette color, or to a shade of the same one. `level` (1-based) picks the
 * settings from `levels` and is clamped to the levels there are.
 */
export function createPuzzle(seed: string, level = 1, levels: readonly Level[] = LEVELS): Puzzle {
  const levelNumber = Math.min(Math.max(1, Math.floor(level)), levels.length)
  const settings = levels[levelNumber - 1]
  // A bad level could make a puzzle that can't be finished, so refuse to build it.
  const problems = levelProblems(settings)
  if (problems.length) throw new Error(`Colors level ${levelNumber} is invalid: ${problems.join('; ')}`)
  const rand = createRandom(seed)
  const { width, height } = SCENE
  const { cols, rows } = settings
  const cellW = width / cols
  const cellH = height / rows
  const radius = radiusRange(settings)
  const minShapes = settings.differences + MIN_UNCHANGED_SHAPES

  const shapes: Shape[] = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      // Leave the odd cell empty, unless the scene would end up with too few shapes.
      const skip = rand.next() < settings.emptyChance
      const cellsAfterThis = cols * rows - (row * cols + col) - 1
      if (skip && shapes.length + cellsAfterThis >= minShapes) continue
      const r = rand.int(radius.min, radius.max)
      const jitterX = cellW / 2 - r - SHAPE_MARGIN
      const jitterY = cellH / 2 - r - SHAPE_MARGIN
      shapes.push({
        id: shapes.length,
        kind: rand.pick(SHAPE_KIND_NAMES),
        x: col * cellW + cellW / 2 + (rand.next() * 2 - 1) * jitterX,
        y: row * cellH + cellH / 2 + (rand.next() * 2 - 1) * jitterY,
        r,
        rotation: rand.int(-20, 20),
        color: { name: rand.pick(COLOR_NAMES) },
      })
    }
  }

  // The first few picked are shades of their own color; the rest change to another color.
  const shades = shadeCount(settings)
  const differences = new Map<number, SceneColor>()
  rand
    .shuffle(shapes)
    .slice(0, settings.differences)
    .forEach((shape, i) => {
      const color: SceneColor =
        i < shades
          ? { name: shape.color.name, shade: settings.shadeAmount }
          : { name: rand.pick(changeCandidates(shape.color.name, COLOR_NAMES, MIN_BRIGHTNESS_GAP)) }
      differences.set(shape.id, color)
    })

  // A hint shows roughly where a difference is: a box placed at random around it.
  const hintAreas = new Map<number, Area>()
  const boxW = width * SCENE.hintFraction
  const boxH = height * SCENE.hintFraction
  for (const id of differences.keys()) {
    const s = shapes[id]
    hintAreas.set(id, {
      x: between(rand.next(), Math.max(0, s.x + s.r - boxW), Math.min(width - boxW, s.x - s.r)),
      y: between(rand.next(), Math.max(0, s.y + s.r - boxH), Math.min(height - boxH, s.y - s.r)),
      width: boxW,
      height: boxH,
    })
  }

  return { level: levelNumber, width, height, shapes, differences, hintAreas }
}

/** Maps t in [0, 1) onto [min, max]. */
function between(t: number, min: number, max: number): number {
  return min + t * (max - min)
}

/** How many of the differences are shades of the same color. */
export function shadeDifferenceCount(puzzle: Puzzle): number {
  return [...puzzle.differences.values()].filter((c) => c.shade).length
}

export function shapesForScene(puzzle: Puzzle, scene: 'a' | 'b'): Shape[] {
  if (scene === 'a') return puzzle.shapes
  return puzzle.shapes.map((s) => {
    const color = puzzle.differences.get(s.id)
    return color ? { ...s, color } : s
  })
}

/** The unfound difference under a tap, if any. Taps get some slack around each shape. */
export function differenceAt(puzzle: Puzzle, x: number, y: number, found: number[]): number | null {
  let best: { id: number; dist: number } | null = null
  for (const id of puzzle.differences.keys()) {
    if (found.includes(id)) continue
    const s = puzzle.shapes[id]
    const dist = Math.hypot(s.x - x, s.y - y)
    if (dist <= s.r + SCENE.tapSlack && (!best || dist < best.dist)) best = { id, dist }
  }
  return best?.id ?? null
}

/** Points for a round with no mistakes or hints (see lib/scoring.ts). */
export function scoreFor(seconds: number): number {
  return colorsPoints({ seconds })
}
