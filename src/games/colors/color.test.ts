import { describe, expect, it } from 'vitest'
import { brightness, mix, resolveColor } from './color.ts'
import { LEVELS, PALETTE, type ColorName } from './config.ts'

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
/** Sum of the channel differences between two #rrggbb colors. */
const distance = (a: string, b: string) => channels(a).reduce((sum, c, i) => sum + Math.abs(c - channels(b)[i]), 0)

describe('mix', () => {
  it('moves a color part of the way toward another', () => {
    expect(mix('#881c1c', '#ffffff', 0)).toBe('#881c1c')
    expect(mix('#881c1c', '#ffffff', 1)).toBe('#ffffff')
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mix('#204060', '#000000', 0.25)).toBe('#183048')
  })

  it('keeps the amount between 0 and 1', () => {
    expect(mix('#881c1c', '#ffffff', -1)).toBe('#881c1c')
    expect(mix('#881c1c', '#ffffff', 2)).toBe('#ffffff')
  })
})

describe('brightness', () => {
  it('runs from 0 for black to 1 for white', () => {
    expect(brightness('#000000')).toBe(0)
    expect(brightness('#ffffff')).toBe(1)
  })
})

describe('resolveColor', () => {
  it('uses the palette value for the theme', () => {
    expect(resolveColor({ name: 'red' }, 'light')).toBe('#881c1c')
    expect(resolveColor({ name: 'red' }, 'dark')).toBe('#d64545')
  })

  it('lightens dark colors and darkens light ones', () => {
    const lightInk = resolveColor({ name: 'ink', shade: 0.3 }, 'light')
    const darkInk = resolveColor({ name: 'ink', shade: 0.3 }, 'dark')
    expect(brightness(lightInk)).toBeGreaterThan(brightness('#111111'))
    expect(brightness(darkInk)).toBeLessThan(brightness('#f2efe8'))
  })

  it('makes even the subtlest shade visibly different from the color, in both themes', () => {
    const subtlest = Math.min(...LEVELS.filter((l) => l.shadeShare > 0).map((l) => l.shadeAmount))
    for (const color of PALETTE) {
      for (const theme of ['light', 'dark'] as const) {
        const shaded = resolveColor({ name: color.name, shade: subtlest }, theme)
        expect(distance(shaded, color[theme])).toBeGreaterThanOrEqual(60)
      }
    }
  })

  it('throws for a color that is not in the palette', () => {
    expect(() => resolveColor({ name: 'mauve' as ColorName }, 'light')).toThrow(/Unknown scene color/)
  })
})
