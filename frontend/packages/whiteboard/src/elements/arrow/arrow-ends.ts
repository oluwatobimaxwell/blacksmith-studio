import type { BoardDocument } from '../../model/board-document'
import { centreOf, type Point, type Rect } from '../../model/geometry'
import { SIDES, sideFacing, sidePoint, type Side } from '../../model/sides'
import { boundsOfElement } from '../../registry/element-geometry'
import { definitionOf } from '../../registry/element-registry'
import type { ArrowElement } from './arrow-element'
import { arrowRoute } from './arrow-route'
import { routeCost } from './route-cost'

/** Where one end of an arrow lies, and the side it leaves or enters by when joined. */
export interface ArrowEnd {
  at: Point
  side?: Side
}

/** Extra costs: leaving or entering by a side that does not face the other end, and by a side another arrow on the
 *  same element already uses, so lines do not lie on top of each other. */
const TURNED_AWAY = 40
const SHARED = 200

/** Where an arrow's two ends lie on the board now. A free end, or one whose element is gone, lies at its own point. A
 *  joined end lies at the middle of its side: the side named, or else the one giving the cheapest route, one that goes
 *  round the boxes on the board rather than through them, with the fewest turns. */
export function arrowEnds(arrow: ArrowElement, board: BoardDocument): [ArrowEnd, ArrowEnd] {
  const boxOf = (id?: string) => {
    const element = id ? board.elements[id] : undefined
    return element ? boundsOfElement(element, board) : null
  }
  const [fromBox, toBox] = [boxOf(arrow.from), boxOf(arrow.to)]
  const [towardEnd, towardStart] = [
    toBox ? centreOf(toBox) : arrow.end,
    fromBox ? centreOf(fromBox) : { x: arrow.x, y: arrow.y },
  ]
  const endsOf = (box: Rect | null, named: Side | undefined, free: Point): ArrowEnd[] =>
    !box ? [{ at: free }] : (named ? [named] : SIDES).map((side) => ({ at: sidePoint(box, side), side }))
  const starts = endsOf(fromBox, arrow.fromSide, { x: arrow.x, y: arrow.y })
  const ends = endsOf(toBox, arrow.toSide, arrow.end)
  if (starts.length === 1 && ends.length === 1) return [starts[0]!, ends[0]!]

  const boxes = Object.values(board.elements)
    .filter((element) => element.id !== arrow.id && isObstacle(element.type))
    .map((element) => boundsOfElement(element, board)!)
  const turnedAway = (box: Rect | null, end: ArrowEnd, toward: Point) =>
    box && end.side && end.side !== sideFacing(box, toward) ? TURNED_AWAY : 0
  const used = (id?: string) => (id ? sidesUsed(board, id, arrow.id) : new Set<Side>())
  const [usedByStart, usedByEnd] = [used(arrow.from), used(arrow.to)]
  const shared = (taken: Set<Side>, end: ArrowEnd) => (end.side && taken.has(end.side) ? SHARED : 0)
  let best: [ArrowEnd, ArrowEnd] = [starts[0]!, ends[0]!]
  let lowest = Infinity
  for (const start of starts)
    for (const end of ends) {
      const cost =
        routeCost(arrowRoute(start, end), boxes) +
        turnedAway(fromBox, start, towardEnd) +
        turnedAway(toBox, end, towardStart) +
        shared(usedByStart, start) +
        shared(usedByEnd, end)
      if (cost < lowest) [best, lowest] = [[start, end], cost]
    }
  return best
}

/** The sides of an element other arrows join it by: the side named, or the one facing their other end. Worked out
 *  without routing them, so no arrow waits on another. */
function sidesUsed(board: BoardDocument, id: string, skip: string): Set<Side> {
  const box = board.elements[id] && boundsOfElement(board.elements[id], board)
  const sides = new Set<Side>()
  if (!box) return sides
  for (const element of Object.values(board.elements)) {
    if (element.type !== 'arrow' || element.id === skip) continue
    const other = element as unknown as ArrowElement
    const [here, named, far] =
      other.from === id
        ? [true, other.fromSide, other.to ?? null]
        : other.to === id
          ? [true, other.toSide, other.from ?? null]
          : [false]
    if (!here) continue
    const farElement = far ? board.elements[far] : undefined
    const farBox = farElement ? boundsOfElement(farElement, board) : null
    const toward = farBox ? centreOf(farBox) : other.from === id ? other.end : other
    sides.add(named ?? sideFacing(box, toward))
  }
  return sides
}

/** What a route goes round: things arrows can join, but not areas drawn behind others, which arrows cross freely. */
function isObstacle(type: string) {
  const definition = definitionOf(type)
  return !!definition?.connectable && !definition.behind
}
