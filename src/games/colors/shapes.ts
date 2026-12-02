// The shape kinds a puzzle can use and how each is drawn. Adding a kind here is enough for the
// generator to start using it and for the scene to draw it.

/** Where a shape sits and how big it is: (x, y) is its center and r is half its size. */
export interface Placement {
  x: number
  y: number
  r: number
}

export type Geometry = { type: 'circle' } | { type: 'polygon'; points: [number, number][] }

export const SHAPE_KINDS = {
  circle: () => ({ type: 'circle' }),
  square: ({ x, y, r }) => ({
    type: 'polygon',
    points: [
      [x - r, y - r],
      [x + r, y - r],
      [x + r, y + r],
      [x - r, y + r],
    ],
  }),
  triangle: ({ x, y, r }) => ({
    type: 'polygon',
    points: [
      [x, y - r],
      [x + r, y + r * 0.8],
      [x - r, y + r * 0.8],
    ],
  }),
  diamond: ({ x, y, r }) => ({
    type: 'polygon',
    points: [
      [x, y - r],
      [x + r, y],
      [x, y + r],
      [x - r, y],
    ],
  }),
} satisfies Record<string, (p: Placement) => Geometry>

export type ShapeKind = keyof typeof SHAPE_KINDS

/** Every shape kind, in a fixed order so a seed always picks the same kinds. */
export const SHAPE_KIND_NAMES = Object.keys(SHAPE_KINDS) as ShapeKind[]

export function geometryFor(kind: ShapeKind, placement: Placement): Geometry {
  return SHAPE_KINDS[kind](placement)
}
