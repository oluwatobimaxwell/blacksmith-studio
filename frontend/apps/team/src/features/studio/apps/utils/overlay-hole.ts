import type { AnchorRect } from '@blacksmith/ui-kit'

/** A clip path covering the window but for a hole where the app's frame is, so a shade drawn with it dims Studio's
 *  page around the frame, and clicks in the hole reach the frame. */
export function overlayHole({ top, left, width, height }: AnchorRect): string {
  const right = left + width
  const bottom = top + height
  return (
    `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ` +
    `${left}px ${top}px, ${right}px ${top}px, ${right}px ${bottom}px, ${left}px ${bottom}px, ${left}px ${top}px)`
  )
}
