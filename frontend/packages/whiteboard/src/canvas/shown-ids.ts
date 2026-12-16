import type { BoardDocument } from '../model/board-document'
import { intersects, type Rect } from '../model/geometry'
import { boundsOfElement } from '../registry/element-geometry'

/** Room round the view within which elements are still drawn, so they are there before they scroll in. */
const MARGIN = 200

/** The ids to draw, back to front: those whose box lies in or near the area shown. */
export function shownIds(board: BoardDocument, area: Rect): string[] {
  const near = { x: area.x - MARGIN, y: area.y - MARGIN, w: area.w + 2 * MARGIN, h: area.h + 2 * MARGIN }
  return board.order.filter((id) => {
    const element = board.elements[id]
    const box = element && boundsOfElement(element, board)
    return !!box && intersects(box, near)
  })
}
