import { useSyncExternalStore, type MouseEvent } from 'react'
import { getTheme, subscribeTheme, type Theme } from '../../lib/theme.ts'
import { resolveColor } from './color.ts'
import { BACKGROUND } from './config.ts'
import type { Puzzle, Shape } from './puzzle.ts'
import { geometryFor } from './shapes.ts'

export interface Miss {
  key: number
  x: number
  y: number
  scene: 'a' | 'b'
}

interface SceneProps {
  label: string
  scene: 'a' | 'b'
  puzzle: Puzzle
  shapes: Shape[]
  found: number[]
  hinted: number | null
  misses: Miss[]
  onTap: (x: number, y: number) => void
}

export default function Scene({ label, scene, puzzle, shapes, found, hinted, misses, onTap }: SceneProps) {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => 'light' as const)

  const handleClick = (event: MouseEvent<SVGSVGElement>) => {
    const svg = event.currentTarget
    const matrix = svg.getScreenCTM()
    if (!matrix) return
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    // Ignore taps in the letterbox around the scene.
    if (point.x < 0 || point.y < 0 || point.x > puzzle.width || point.y > puzzle.height) return
    onTap(point.x, point.y)
  }

  return (
    <svg
      className="scene"
      viewBox={`0 0 ${puzzle.width} ${puzzle.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={label}
      onClick={handleClick}
    >
      <rect width={puzzle.width} height={puzzle.height} fill={BACKGROUND[theme]} />
      {shapes.map((s) => (
        <ShapeMark key={s.id} shape={s} theme={theme} />
      ))}
      {found.map((id) => {
        const s = puzzle.shapes[id]
        const size = s.r * 2 + 18
        return (
          <rect
            key={`found-${id}`}
            className="scene-found"
            x={s.x - size / 2}
            y={s.y - size / 2}
            width={size}
            height={size}
          />
        )
      })}
      {hinted !== null && <rect className="scene-hint" {...puzzle.hintAreas.get(hinted)} />}
      {misses
        .filter((m) => m.scene === scene)
        .map((m) => (
          <g key={m.key} className="scene-miss" transform={`translate(${m.x} ${m.y})`}>
            <path d="M-10 -10 L10 10 M10 -10 L-10 10" />
          </g>
        ))}
    </svg>
  )
}

function ShapeMark({ shape: s, theme }: { shape: Shape; theme: Theme }) {
  const fill = resolveColor(s.color, theme)
  const geometry = geometryFor(s.kind, s)
  if (geometry.type === 'circle') return <circle cx={s.x} cy={s.y} r={s.r} fill={fill} />
  return (
    <polygon
      points={geometry.points.map(([x, y]) => `${x},${y}`).join(' ')}
      fill={fill}
      transform={`rotate(${s.rotation} ${s.x} ${s.y})`}
    />
  )
}
