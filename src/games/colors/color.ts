import type { Theme } from '../../lib/theme.ts'
import { PALETTE, type ColorName } from './config.ts'

/**
 * A shape's color: a palette color, optionally shaded. A shade is stored as an amount rather than a
 * hex value so it can be drawn in either theme.
 */
export interface SceneColor {
  name: ColorName
  /** How far the color moves toward white or black (0–1). Absent for the plain palette color. */
  shade?: number
}

const BY_NAME = new Map<string, (typeof PALETTE)[number]>(PALETTE.map((c) => [c.name, c]))

function channels(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16)
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff]
}

const toHex = (channel: number) => Math.round(channel).toString(16).padStart(2, '0')

/** Mixes a #rrggbb color `amount` (0–1) of the way toward another. */
export function mix(hex: string, toward: string, amount: number): string {
  const t = Math.min(1, Math.max(0, amount))
  const from = channels(hex)
  const to = channels(toward)
  return `#${from.map((c, i) => toHex(c + (to[i] - c) * t)).join('')}`
}

/** Perceived brightness of a #rrggbb color, from 0 (black) to 1 (white). */
export function brightness(hex: string): number {
  const [r, g, b] = channels(hex)
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}

/**
 * The hex value to draw a scene color with in a theme. A shade moves toward white or black,
 * whichever is farther from the color, so the change is as visible as it can be.
 */
export function resolveColor(color: SceneColor, theme: Theme): string {
  const entry = BY_NAME.get(color.name)
  if (!entry) throw new Error(`Unknown scene color: ${color.name}`)
  const base = entry[theme]
  if (!color.shade) return base
  return mix(base, brightness(base) < 0.5 ? '#ffffff' : '#000000', color.shade)
}

/** How far apart two palette colors are in brightness: the smaller of the gaps in the two themes. */
export function brightnessGap(a: ColorName, b: ColorName): number {
  const [x, y] = [BY_NAME.get(a), BY_NAME.get(b)]
  if (!x || !y) throw new Error(`Unknown scene color: ${!x ? a : b}`)
  return Math.min(Math.abs(brightness(x.light) - brightness(y.light)), Math.abs(brightness(x.dark) - brightness(y.dark)))
}

/**
 * The colors a shape can change to: every other color that differs enough in brightness. If none
 * does, the one that comes closest.
 */
export function changeCandidates(from: ColorName, names: readonly ColorName[], minGap: number): ColorName[] {
  const others = names.filter((n) => n !== from)
  const clear = others.filter((n) => brightnessGap(from, n) >= minGap)
  if (clear.length) return clear
  const best = Math.max(...others.map((n) => brightnessGap(from, n)))
  return others.filter((n) => brightnessGap(from, n) === best)
}
