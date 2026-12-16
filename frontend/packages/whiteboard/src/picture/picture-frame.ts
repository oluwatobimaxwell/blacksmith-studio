import type { BoardDocument } from '../model/board-document'
import { unionOf } from '../model/geometry'
import { boundsOfElement } from '../registry/element-geometry'

/** The picture's id, for whatever takes a screenshot of it. */
export const PICTURE_ID = 'board-picture'

/** Room round a board's elements in its picture. */
const PADDING = 32

/** The part of the board a picture shows, everything with room round it, and the picture's size in pixels: the board's
 *  own size, made smaller when its longest side would pass `maxSide`. */
export function pictureFrame(board: BoardDocument, maxSide: number) {
  const all = unionOf(board.order.map((id) => boundsOfElement(board.elements[id]!, board)).filter((box) => !!box))
  const box = all
    ? { x: all.x - PADDING, y: all.y - PADDING, w: all.w + 2 * PADDING, h: all.h + 2 * PADDING }
    : { x: 0, y: 0, w: 2 * PADDING, h: 2 * PADDING }
  const scale = Math.min(1, maxSide / Math.max(box.w, box.h))
  return { box, width: Math.round(box.w * scale), height: Math.round(box.h * scale) }
}
