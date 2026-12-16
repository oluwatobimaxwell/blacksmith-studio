import { centreOf, type Point, type Rect } from './geometry'

/** A side of a box, where an arrow leaves or enters it. */
export type Side = 'top' | 'right' | 'bottom' | 'left'

export const SIDES: readonly Side[] = ['top', 'right', 'bottom', 'left']

/** The middle of a side of a box. */
export function sidePoint(box: Rect, side: Side): Point {
  if (side === 'top') return { x: box.x + box.w / 2, y: box.y }
  if (side === 'bottom') return { x: box.x + box.w / 2, y: box.y + box.h }
  if (side === 'left') return { x: box.x, y: box.y + box.h / 2 }
  return { x: box.x + box.w, y: box.y + box.h / 2 }
}

/** Which way a side faces, one unit long. */
export const outward = (side: Side): Point =>
  ({ top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } })[side]

/** Whether a side faces left or right. */
export const isAcross = (side: Side) => side === 'left' || side === 'right'

/** The side of a box that faces a point: across or up and down, whichever way the point lies further. */
export function sideFacing(box: Rect, point: Point): Side {
  const centre = centreOf(box)
  const [dx, dy] = [point.x - centre.x, point.y - centre.y]
  return Math.abs(dx) * box.h >= Math.abs(dy) * box.w ? (dx >= 0 ? 'right' : 'left') : dy >= 0 ? 'bottom' : 'top'
}

/** The side of a box whose middle is nearest a point. */
export const nearestSide = (box: Rect, point: Point): Side =>
  SIDES.reduce((best, side) => {
    const [a, b] = [sidePoint(box, side), sidePoint(box, best)]
    return Math.hypot(a.x - point.x, a.y - point.y) < Math.hypot(b.x - point.x, b.y - point.y) ? side : best
  })
