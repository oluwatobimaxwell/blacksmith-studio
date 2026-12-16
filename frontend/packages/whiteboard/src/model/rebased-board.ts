import type { BoardDocument } from './board-document'
import type { BoardElement } from './board-element'
import { sameElement } from './same-element'

/** Changes made on `draft` since `base`, laid over `server`, a newer board that came in meanwhile, as from the agent:
 *  what the draft added or changed keeps its version, what it took away stays away, and everything else is the
 *  server's. In front-to-back order the server's elements keep theirs, and the draft's new ones go on top. */
export function rebasedBoard(draft: BoardDocument, base: BoardDocument, server: BoardDocument): BoardDocument {
  const elements: Record<string, BoardElement> = { ...server.elements }
  for (const [id, element] of Object.entries(draft.elements)) {
    if (!sameElement(element, base.elements[id])) elements[id] = element
  }
  for (const id of Object.keys(base.elements)) {
    if (!(id in draft.elements)) delete elements[id]
  }
  const order = server.order.filter((id) => id in elements)
  const placed = new Set(order)
  for (const id of draft.order) {
    if (id in elements && !placed.has(id)) order.push(id)
  }
  return { ...server, elements, order }
}
