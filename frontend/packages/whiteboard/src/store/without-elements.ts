import type { BoardDocument } from '../model/board-document'
import { definitionOf } from '../registry/element-registry'

/** The board with these elements taken away, and each one that followed them (an arrow joined to one) told, so it
 *  stays where it was rather than losing its place. */
export function withoutElements(board: BoardDocument, removed: ReadonlySet<string>): BoardDocument {
  const elements = Object.fromEntries(
    Object.entries(board.elements)
      .filter(([id]) => !removed.has(id))
      .map(([id, element]) => {
        const afterRemoved = definitionOf(element.type)?.afterRemoved
        return [id, afterRemoved ? afterRemoved(element, removed, board) : element]
      }),
  )
  return { ...board, elements, order: board.order.filter((id) => !removed.has(id)) }
}
