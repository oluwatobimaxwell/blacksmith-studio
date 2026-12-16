import { type RefObject } from 'react'
import { CANVAS_DESIGN_WIDTH } from '../../atoms/sandbox-frame'
import { useContentBoxSize } from '../../hooks'

/**
 * How much to shrink a canvas so its full width fits the bubble.
 *
 * The frame is always laid out at its own design width and then scaled
 * down, rather than being given the bubble's width directly. Handing
 * it the narrow width would make it re-flow — the reader would see a
 * different layout in the thread than when they expanded it, and an
 * interface with a responsive breakpoint would collapse into its
 * mobile design. Scaling keeps the preview a faithful miniature.
 *
 * Never scales above 1: a bubble wider than the design width shows the
 * canvas at its natural size rather than blowing it up.
 *
 * The measured width comes back with it: a preview held to a fixed
 * height has to fit both axes and centre what is left over, and doing
 * that from a second observer is how the two would drift apart.
 *
 * Only the scale policy lives here. Measurement is `useContentBoxSize`,
 * shared with the modal's own fit — two hand-rolled ResizeObservers
 * drifted on which box they measured, which is the bug that comment
 * warns about.
 */
export function usePreviewScale(
  containerRef: RefObject<HTMLElement | null>,
  designWidth: number = CANVAS_DESIGN_WIDTH,
): { scale: number; width: number } {
  const { width } = useContentBoxSize(containerRef)
  if (width <= 0 || designWidth <= 0) return { scale: 1, width }
  return { scale: Math.min(1, width / designWidth), width }
}
