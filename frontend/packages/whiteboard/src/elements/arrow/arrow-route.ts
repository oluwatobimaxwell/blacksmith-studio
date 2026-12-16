import type { Point } from '../../model/geometry'
import { isAcross, outward } from '../../model/sides'
import type { ArrowEnd } from './arrow-ends'

/** How far an arrow runs straight out of a side before it turns. */
const STUB = 24

/** The bends of an arrow between two ends, in right angles: straight out of each joined side, then across in the
 *  middle, turning as few times as it can. Points in a row are merged. */
export function arrowRoute(start: ArrowEnd, end: ArrowEnd): Point[] {
  const stub = ({ at, side }: ArrowEnd) =>
    side ? { x: at.x + outward(side).x * STUB, y: at.y + outward(side).y * STUB } : at
  const [a, b] = [stub(start), stub(end)]
  const across = start.side
    ? isAcross(start.side)
    : end.side
      ? !isAcross(end.side)
      : Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)
  const middle =
    a.x === b.x || a.y === b.y
      ? []
      : across
        ? [
            { x: (a.x + b.x) / 2, y: a.y },
            { x: (a.x + b.x) / 2, y: b.y },
          ]
        : [
            { x: a.x, y: (a.y + b.y) / 2 },
            { x: b.x, y: (a.y + b.y) / 2 },
          ]
  return merged([start.at, a, ...middle, b, end.at])
}

/** The points with repeats and middles of straight runs taken out. */
function merged(points: Point[]): Point[] {
  const kept = points.filter((point, at) => at === 0 || point.x !== points[at - 1]!.x || point.y !== points[at - 1]!.y)
  return kept.filter((point, at) => {
    const [before, after] = [kept[at - 1], kept[at + 1]]
    if (!before || !after) return true
    return !((before.x === point.x && point.x === after.x) || (before.y === point.y && point.y === after.y))
  })
}
