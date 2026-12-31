import type { AnchorRect } from '../../hooks/use-anchor-rect'

export type CoachMarkSide = 'top' | 'bottom' | 'left' | 'right'

export interface MarkPlacement {
  side: CoachMarkSide
  top: number
  left: number
}

export interface Viewport {
  width: number
  height: number
}

/** Space between the mark and the thing it points at. */
export const MARK_GAP = 12
/** Closest the mark is allowed to sit to the edge of the screen. */
const EDGE = 12

/**
 * Where to put the card, given where the anchor is.
 *
 * A pure function of four rectangles so the decision is testable
 * without a browser — which matters, because "it flips when there is
 * no room below" is the behaviour that breaks silently on the one
 * screen size nobody checked.
 *
 * `preferred` is honoured when it fits and abandoned when it does
 * not. Fitting means the whole card, not most of it: a card half off
 * the bottom of the screen has a Next button nobody can press.
 */
export function placeMark({
  anchor,
  mark,
  viewport,
  preferred = 'bottom',
}: {
  anchor: AnchorRect
  mark: { width: number; height: number }
  viewport: Viewport
  preferred?: CoachMarkSide
}): MarkPlacement {
  const side = fits(preferred, anchor, mark, viewport)
    ? preferred
    : ((['bottom', 'top', 'right', 'left'] as CoachMarkSide[]).find((option) => fits(option, anchor, mark, viewport)) ??
      preferred)

  return { side, ...coordsFor(side, anchor, mark, viewport) }
}

function fits(
  side: CoachMarkSide,
  anchor: AnchorRect,
  mark: { width: number; height: number },
  viewport: Viewport,
): boolean {
  if (side === 'bottom') {
    return anchor.top + anchor.height + MARK_GAP + mark.height + EDGE <= viewport.height
  }
  if (side === 'top') {
    return anchor.top - MARK_GAP - mark.height - EDGE >= 0
  }
  if (side === 'right') {
    return anchor.left + anchor.width + MARK_GAP + mark.width + EDGE <= viewport.width
  }
  return anchor.left - MARK_GAP - mark.width - EDGE >= 0
}

function coordsFor(
  side: CoachMarkSide,
  anchor: AnchorRect,
  mark: { width: number; height: number },
  viewport: Viewport,
): { top: number; left: number } {
  if (side === 'bottom' || side === 'top') {
    return {
      // Clamped on both axes, not just the one the side is about. No
      // side fits on a short enough viewport, and the fallback is
      // whichever was asked for — a card whose buttons are below the
      // fold is a tour nobody can leave.
      top: clamp(
        side === 'bottom' ? anchor.top + anchor.height + MARK_GAP : anchor.top - mark.height - MARK_GAP,
        viewport.height - mark.height - EDGE,
      ),
      left: clamp(anchor.left + anchor.width / 2 - mark.width / 2, viewport.width - mark.width - EDGE),
    }
  }
  return {
    top: clamp(anchor.top + anchor.height / 2 - mark.height / 2, viewport.height - mark.height - EDGE),
    left: clamp(
      side === 'right' ? anchor.left + anchor.width + MARK_GAP : anchor.left - mark.width - MARK_GAP,
      viewport.width - mark.width - EDGE,
    ),
  }
}

/** Kept on screen, and never pushed past the near edge trying to
 *  respect the far one — a viewport narrower than the card would
 *  otherwise place it off the left. */
function clamp(value: number, max: number): number {
  return Math.max(EDGE, Math.min(value, Math.max(EDGE, max)))
}
