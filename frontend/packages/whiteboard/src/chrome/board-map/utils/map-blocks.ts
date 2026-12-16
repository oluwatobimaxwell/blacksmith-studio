import type { BoardDocument } from '../../../model/board-document'
import type { Rect } from '../../../model/geometry'
import { boundsOfElement } from '../../../registry/element-geometry'
import { definitionOf } from '../../../registry/element-registry'

/** One element as the map draws it: its box, filled or outlined. */
export interface MapBlock {
  id: string
  box: Rect
  outline: boolean
}

/** The elements the map draws, back to front, each as its type says it shows there. */
export function mapBlocks(board: BoardDocument): MapBlock[] {
  return board.order.flatMap((id) => {
    const element = board.elements[id]
    const look = element && definitionOf(element.type)?.map
    const box = element && boundsOfElement(element, board)
    if (!box || look === 'none') return []
    return [{ id, box, outline: look === 'outline' }]
  })
}
