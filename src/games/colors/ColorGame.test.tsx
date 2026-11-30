// Testing the Spot The Difference game screen
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { colorsPoints, HINT_PENALTY_SECONDS, MISTAKE_PENALTY_SECONDS } from '../../lib/scoring.ts'
import { setTheme } from '../../lib/theme.ts'
import { createGuestState } from '../../state/store.ts'
import { TODAY } from '../../test/fixtures.ts'
import { renderWithApp } from '../../test/render.tsx'
import { resolveColor } from './color.ts'
import ColorGame from './ColorGame.tsx'
import { BACKGROUND, LEVELS, PLAYS_PER_LEVEL } from './config.ts'
import { createPuzzle, differenceAt, type Puzzle } from './puzzle.ts'

// jsdom has no SVG layout, so taps can't be turned into scene coordinates. This makes a tap's
// screen position the same as its scene position.
function mapTapsStraightToScene() {
  Object.defineProperty(SVGSVGElement.prototype, 'getScreenCTM', {
    configurable: true,
    value: () => ({ inverse: () => ({}) }),
  })
  vi.stubGlobal(
    'DOMPoint',
    class {
      x: number
      y: number
      constructor(x: number, y: number) {
        this.x = x
        this.y = y
      }
      matrixTransform() {
        return this
      }
    },
  )
}

afterEach(() => {
  delete (SVGSVGElement.prototype as { getScreenCTM?: unknown }).getScreenCTM
  vi.unstubAllGlobals()
  delete document.documentElement.dataset.theme
})

/** A guest who has finished `plays` Colors rounds but not today's, so they get the daily puzzle for their level. */
const guestWithPlays = (plays: number) => ({ ...createGuestState(TODAY), playsByGame: { colors: plays } })

function tapEveryDifference(scene: HTMLElement, puzzle: Puzzle) {
  for (const id of puzzle.differences.keys()) {
    fireEvent.click(scene, { clientX: puzzle.shapes[id].x, clientY: puzzle.shapes[id].y })
  }
}

/** The fill of each shape drawn in a scene, in shape order (the first rect is the background). */
const shapeFills = (scene: HTMLElement) => [...scene.children].slice(1).map((el) => el.getAttribute('fill'))

describe('ColorGame', () => {
  it('shows the hint as an area on both scenes, not a mark on the exact shape', async () => {
    const user = userEvent.setup()
    renderWithApp(<ColorGame />, { route: '/play/colors' })

    await user.click(screen.getByRole('button', { name: 'Hint' }))

    const hints = document.querySelectorAll('.scene-hint')
    expect(hints).toHaveLength(2)
    for (const hint of hints) {
      expect(hint.tagName).toBe('rect')
      expect(hint).toHaveAttribute('width', '200')
      expect(hint).toHaveAttribute('height', '150')
    }
  })

  it('saves the round with a wrong tap and a hint once every difference is found', async () => {
    mapTapsStraightToScene()
    const user = userEvent.setup()
    // A guest who hasn't played Colors today gets the daily puzzle, so the test can rebuild it.
    const { actions } = renderWithApp(<ColorGame />, { state: createGuestState(TODAY), route: '/play/colors' })
    const puzzle = createPuzzle(`colors:${TODAY}`, 1)
    const sceneA = screen.getByRole('img', { name: /^Scene A/ })

    await user.click(screen.getByRole('button', { name: 'Hint' }))
    const empty = { x: 0, y: 0 }
    while (differenceAt(puzzle, empty.x, empty.y, []) !== null) empty.x += 10
    fireEvent.click(sceneA, { clientX: empty.x, clientY: empty.y })
    tapEveryDifference(sceneA, puzzle)

    await waitFor(() => expect(actions.recordResult).toHaveBeenCalledTimes(1), { timeout: 2000 })
    const result = vi.mocked(actions.recordResult).mock.calls[0][0]
    expect(result).toMatchObject({ gameId: 'colors', hintsUsed: 1, hintPenalty: HINT_PENALTY_SECONDS })
    // durationSec includes the penalty seconds; colorsPoints adds them itself.
    const clockSeconds = result.durationSec - MISTAKE_PENALTY_SECONDS - HINT_PENALTY_SECONDS
    expect(result.points).toBe(colorsPoints({ seconds: clockSeconds, wrongTaps: 1, hints: 1 }))
    expect(result.stats).toEqual(expect.arrayContaining(['5 of 5 found', '1 wrong tap', '1 hint', 'Level 1']))
    expect(result).toMatchObject({ highlight: '5/5', details: { level: 1, differences: 5, shades: 0 } })
  })

  it('gives a player who has finished more rounds a harder level', async () => {
    mapTapsStraightToScene()
    const plays = PLAYS_PER_LEVEL * 2
    const { actions } = renderWithApp(<ColorGame />, { state: guestWithPlays(plays), route: '/play/colors' })
    const puzzle = createPuzzle(`colors:${TODAY}`, 3)
    const { differences } = LEVELS[2]

    expect(document.querySelectorAll('.found-meter span[aria-hidden="true"]')).toHaveLength(differences)
    expect(document.querySelector('.found-meter output')).toHaveTextContent(`0 of ${differences} found`)

    tapEveryDifference(screen.getByRole('img', { name: /^Scene A/ }), puzzle)

    await waitFor(() => expect(actions.recordResult).toHaveBeenCalledTimes(1), { timeout: 2000 })
    const result = vi.mocked(actions.recordResult).mock.calls[0][0]
    expect(result.stats).toEqual(expect.arrayContaining([`${differences} of ${differences} found`, 'Level 3']))
    expect(result).toMatchObject({
      highlight: `${differences}/${differences}`,
      details: { level: 3, differences, shades: 3 },
    })
  })

  it('draws the differences in scene B as shades of the same color on the hardest level', () => {
    renderWithApp(<ColorGame />, { state: guestWithPlays(10_000), route: '/play/colors' })
    const puzzle = createPuzzle(`colors:${TODAY}`, LEVELS.length)
    const fillsA = shapeFills(screen.getByRole('img', { name: /^Scene A/ }))
    const fillsB = shapeFills(screen.getByRole('img', { name: /^Scene B/ }))

    expect(fillsA).toEqual(puzzle.shapes.map((s) => resolveColor(s.color, 'light')))
    puzzle.shapes.forEach((s, i) => {
      const changed = puzzle.differences.get(s.id)
      if (!changed) return expect(fillsB[i]).toBe(fillsA[i])
      expect(changed).toEqual({ name: s.color.name, shade: LEVELS[LEVELS.length - 1].shadeAmount })
      expect(fillsB[i]).toBe(resolveColor(changed, 'light'))
      expect(fillsB[i]).not.toBe(fillsA[i])
    })
  })

  it('draws the scene in the dark palette and follows theme changes', () => {
    document.documentElement.dataset.theme = 'dark'
    renderWithApp(<ColorGame />, { state: createGuestState(TODAY), route: '/play/colors' })
    const puzzle = createPuzzle(`colors:${TODAY}`, 1)
    const sceneA = screen.getByRole('img', { name: /^Scene A/ })

    expect(sceneA.querySelector('rect')).toHaveAttribute('fill', BACKGROUND.dark)
    expect(shapeFills(sceneA)).toEqual(puzzle.shapes.map((s) => resolveColor(s.color, 'dark')))

    act(() => setTheme('light'))
    expect(sceneA.querySelector('rect')).toHaveAttribute('fill', BACKGROUND.light)
    expect(shapeFills(sceneA)).toEqual(puzzle.shapes.map((s) => resolveColor(s.color, 'light')))
  })
})
