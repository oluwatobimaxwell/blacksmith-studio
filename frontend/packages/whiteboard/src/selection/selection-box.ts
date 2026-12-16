import type { BoardDocument } from '../model/board-document'
import { unionOf, type Rect } from '../model/geometry'
import { boundsOfElement } from '../registry/element-geometry'

/** The box round what is selected, or none. */
export function selectionBox(board: BoardDocument, selection: readonly string[]): Rect | null {
  return unionOf(
    selection
      .map((id) => board.elements[id] && boundsOfElement(board.elements[id], board))
      .filter((box): box is Rect => !!box),
  )
}
