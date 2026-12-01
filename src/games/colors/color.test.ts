import { describe, expect, it } from 'vitest'
import { brightness, brightnessGap, changeCandidates, mix, resolveColor } from './color.ts'
import { COLOR_NAMES, LEVELS, MIN_BRIGHTNESS_GAP, PALETTE, type ColorName } from './config.ts'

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
    expect(resolveColor({ name: 'vermillion' }, 'light')).toBe('#a8400a')
    expect(resolveColor({ name: 'vermillion' }, 'dark')).toBe('#e0561a')
  })

  it('lightens dark colors and darkens light ones', () => {
    const lightGrey = resolveColor({ name: 'grey', shade: 0.3 }, 'light')
    const darkGrey = resolveColor({ name: 'grey', shade: 0.3 }, 'dark')
    expect(brightness(lightGrey)).toBeGreaterThan(brightness('#767676'))
    expect(brightness(darkGrey)).toBeLessThan(brightness('#c4c4c4'))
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

describe('brightnessGap and changeCandidates', () => {
  it('measures the smaller brightness gap of the two themes', () => {
    expect(brightnessGap('grey', 'grey')).toBe(0)
    expect(brightnessGap('green', 'yellow')).toBeCloseTo(
      Math.min(
        Math.abs(brightness('#00694d') - brightness('#968a00')),
        Math.abs(brightness('#2a9d78') - brightness('#f0e442')),
      ),
    )
  })

  it('leaves out the color itself and colors too close in brightness', () => {
    for (const from of COLOR_NAMES) {
      const found = changeCandidates(from, COLOR_NAMES, MIN_BRIGHTNESS_GAP)
      expect(found).not.toContain(from)
      for (const n of found) expect(brightnessGap(from, n)).toBeGreaterThanOrEqual(MIN_BRIGHTNESS_GAP)
    }
  })

  it('falls back to the closest match when nothing meets the gap', () => {
    const found = changeCandidates('grey', COLOR_NAMES, 5)
    expect(found.length).toBeGreaterThan(0)
    const best = Math.max(...COLOR_NAMES.filter((n) => n !== 'grey').map((n) => brightnessGap('grey', n)))
    for (const n of found) expect(brightnessGap('grey', n)).toBe(best)
  })
})
