import type { BoardDocument } from '../model/board-document'
import { intersects, type Point, type Rect } from '../model/geometry'
import { definitionOf } from '../registry/element-registry'
import { boundsOfElement, hits } from '../registry/element-geometry'

/** The element on top at a point, or none; with `connectable`, only one an arrow can join, and never `skip`. */
export function elementAt(
  board: BoardDocument,
  point: Point,
  { connectable, skip }: { connectable?: boolean; skip?: string } = {},
): string | null {
  for (const id of [...board.order].reverse()) {
    const element = board.elements[id]
    if (!element || id === skip) continue
    if (connectable && !definitionOf(element.type)?.connectable) continue
    if (hits(element, point, board)) return id
  }
  return null
}

/** The elements a dragged box reaches. */
export function elementsIn(board: BoardDocument, area: Rect): string[] {
  return board.order.filter((id) => {
    const box = board.elements[id] && boundsOfElement(board.elements[id], board)
    return !!box && intersects(box, area)
  })
}
