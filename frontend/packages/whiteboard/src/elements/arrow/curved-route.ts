import type { Point } from '../../model/geometry'
import { outward } from '../../model/sides'
import type { ArrowEnd } from './arrow-ends'

/** How many points a curve is drawn through, and how far it bows out of a side: a share of the distance, up to a
 *  most. */
const STEPS = 24
const BOW = 0.4
const MOST_BOW = 120

/** A curve between two ends, leaving and entering each joined side square to it, through enough points to draw
 *  smooth; an end with no side bows toward the other. */
export function curvedRoute(start: ArrowEnd, end: ArrowEnd): Point[] {
  const reach = Math.min(Math.hypot(end.at.x - start.at.x, end.at.y - start.at.y) * BOW, MOST_BOW)
  const handle = ({ at, side }: ArrowEnd, other: Point) =>
    side
      ? { x: at.x + outward(side).x * reach, y: at.y + outward(side).y * reach }
      : { x: at.x + (other.x - at.x) * BOW, y: at.y + (other.y - at.y) * BOW }
  const [a, b, c, d] = [start.at, handle(start, end.at), handle(end, start.at), end.at]
  return Array.from({ length: STEPS + 1 }, (_, step) => {
    const t = step / STEPS
    const [u, tt, uu] = [1 - t, t * t, (1 - t) * (1 - t)]
    return {
      x: uu * u * a.x + 3 * uu * t * b.x + 3 * u * tt * c.x + tt * t * d.x,
      y: uu * u * a.y + 3 * uu * t * b.y + 3 * u * tt * c.y + tt * t * d.y,
    }
  })
}
