/**
 * Where the card goes.
 *
 * A pure function of four rectangles, which is the point: "it flips
 * when there is no room below" is the behaviour that breaks on the
 * one screen size nobody opened.
 */
import { describe, expect, it } from 'vitest'
import { placeMark } from './place-mark'

const VIEWPORT = { width: 1200, height: 800 }
const MARK = { width: 296, height: 160 }

function anchorAt(top: number, left: number) {
  return { top, left, width: 200, height: 40 }
}

describe('placeMark', () => {
  it('should sit under the anchor when there is room', () => {
    const placement = placeMark({
      anchor: anchorAt(100, 400),
      mark: MARK,
      viewport: VIEWPORT,
    })

    expect(placement.side).toBe('bottom')
    expect(placement.top).toBeGreaterThan(140)
  })

  it('should flip above when the card would run off the bottom', () => {
    // A card half off the screen has a Next button nobody can press.
    const placement = placeMark({
      anchor: anchorAt(700, 400),
      mark: MARK,
      viewport: VIEWPORT,
    })

    expect(placement.side).toBe('top')
    expect(placement.top).toBeLessThan(700)
  })

  it('should honour the side it was asked for when it fits', () => {
    const placement = placeMark({
      anchor: anchorAt(300, 300),
      mark: MARK,
      viewport: VIEWPORT,
      preferred: 'right',
    })

    expect(placement.side).toBe('right')
  })

  it('should abandon the asked-for side rather than run off screen', () => {
    // Anchored to a rail at the right edge: `right` is what the step
    // asked for and there is nowhere to put it.
    const placement = placeMark({
      anchor: anchorAt(300, 1100),
      mark: MARK,
      viewport: VIEWPORT,
      preferred: 'right',
    })

    expect(placement.side).not.toBe('right')
    expect(placement.left + MARK.width).toBeLessThanOrEqual(VIEWPORT.width)
  })

  it('should keep the card on screen beside an anchor at the edge', () => {
    const placement = placeMark({
      anchor: anchorAt(100, 0),
      mark: MARK,
      viewport: VIEWPORT,
    })

    expect(placement.left).toBeGreaterThanOrEqual(0)
  })

  it('should keep the buttons on screen for an anchor at the foot', () => {
    // The rail's last item, with the card asked for beside it. The
    // footer of the card carries Back and Next, so a card running off
    // the bottom is a tour nobody can leave.
    const placement = placeMark({
      anchor: anchorAt(760, 20),
      mark: MARK,
      viewport: VIEWPORT,
      preferred: 'right',
    })

    expect(placement.top + MARK.height).toBeLessThanOrEqual(VIEWPORT.height)
  })

  it('should keep the card on screen even when no side fits', () => {
    // Shorter than the card. Every side is refused, the asked-for one
    // is used anyway, and it still has to be reachable.
    const placement = placeMark({
      anchor: anchorAt(60, 400),
      mark: MARK,
      viewport: { width: 1200, height: 200 },
      preferred: 'bottom',
    })

    expect(placement.top).toBeGreaterThanOrEqual(0)
    expect(placement.left).toBeGreaterThanOrEqual(0)
  })

  it('should not push the card off the near edge of a narrow screen', () => {
    // Phone width, card wider than the room left over. Clamping to
    // the far edge alone would place it at a negative left.
    const placement = placeMark({
      anchor: anchorAt(100, 10),
      mark: MARK,
      viewport: { width: 320, height: 640 },
    })

    expect(placement.left).toBeGreaterThanOrEqual(0)
  })
})
