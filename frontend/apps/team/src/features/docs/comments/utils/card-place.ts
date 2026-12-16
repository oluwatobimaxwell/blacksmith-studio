/** The width of a comment card held over an artifact. */
export const COMMENT_CARD_WIDTH = 300
const GAP = 14

/** Where a comment card opens beside a point in the view: to its right, or to its left near the right edge,
 *  never above the top. */
export function cardPlace(point: { left: number; top: number }, viewWidth: number) {
  const fitsRight = point.left + GAP + COMMENT_CARD_WIDTH <= viewWidth - GAP
  return {
    left: fitsRight ? point.left + GAP : Math.max(GAP, point.left - GAP - COMMENT_CARD_WIDTH),
    top: Math.max(GAP, point.top - 8),
  }
}
