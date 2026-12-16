import type { BoardDocument } from '../model/board-document'
import { sameElement } from '../model/same-element'

/** What one board has that another did not: the ids added and the ids whose element changed. */
export function boardChanges(before: BoardDocument, after: BoardDocument) {
  const added = after.order.filter((id) => !before.elements[id])
  const changed = after.order.filter(
    (id) => before.elements[id] && !sameElement(before.elements[id], after.elements[id]),
  )
  return { added, changed }
}
