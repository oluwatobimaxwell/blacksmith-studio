import type { BoardDocument } from '../model/board-document'
import { contains, type Point } from '../model/geometry'
import { SIDES, sidePoint, type Side } from '../model/sides'
import { boundsOfElement } from '../registry/element-geometry'
import { elementAt } from './hit-test'

/** What an arrow's end joins: an element, and the side it is held to when dropped on one of its dots. */
export interface Join {
  id: string
  side?: Side
}

/** The dot on a side of an element under a point, within `reach`, or none. */
export function dotAt(board: BoardDocument, id: string | null, point: Point, reach: number): Join | null {
  const element = id ? board.elements[id] : undefined
  const box = element && boundsOfElement(element, board)
  if (!box) return null
  const side = SIDES.find((each) => {
    const dot = sidePoint(box, each)
    return Math.hypot(dot.x - point.x, dot.y - point.y) <= reach
  })
  return side ? { id: id!, side } : null
}

/** What an arrow's end dropped at a point joins: an element's dot, held to that side, or anywhere on an element an
 *  arrow can join, leaving it to face the other end. Never `skip`, the arrow itself. */
export function joinAt(board: BoardDocument, point: Point, reach: number, skip?: string): Join | null {
  const id = elementAt(board, point, { connectable: true, skip })
  if (id) return dotAt(board, id, point, reach) ?? { id }
  for (const other of [...board.order].reverse()) {
    if (other === skip) continue
    const element = board.elements[other]
    const box = element && boundsOfElement(element, board)
    const dot = box && contains(box, point, reach) ? dotAt(board, other, point, reach) : null
    if (dot) return dot
  }
  return null
}
