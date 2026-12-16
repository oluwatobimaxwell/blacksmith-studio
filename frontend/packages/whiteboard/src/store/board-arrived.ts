import type { BoardDocument } from '../model/board-document'
import { sameElement } from '../model/same-element'
import { withElements } from './with-elements'
import { withoutElements } from './without-elements'

/** A board that arrives from elsewhere, taken in. Mid-gesture, the person's gesture is kept on top of it and the
 *  gesture now starts from it, so ending or cancelling the gesture never drops what arrived. */
export function boardArrived(incoming: BoardDocument, board: BoardDocument, gestureStart: BoardDocument | null) {
  if (!gestureStart) return { board: incoming, gestureStart: null }
  const moved = board.order.filter((id) => !sameElement(board.elements[id], gestureStart.elements[id]))
  const gone = new Set(gestureStart.order.filter((id) => !board.elements[id]))
  const kept = withElements(
    withoutElements(incoming, gone),
    moved.map((id) => board.elements[id]!),
  )
  return { board: kept, gestureStart: incoming }
}
