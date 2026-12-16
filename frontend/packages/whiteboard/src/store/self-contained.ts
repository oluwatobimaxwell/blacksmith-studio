import type { BoardDocument } from '../model/board-document'
import type { BoardElement } from '../model/board-element'
import { definitionOf } from '../registry/element-registry'

/** Elements taken off a board to stand on their own: what each names among them kept, anything else it named let go,
 *  as an arrow end joined to something not taken lies free where it was. */
export function selfContained(elements: readonly BoardElement[], board: BoardDocument): BoardElement[] {
  const kept = new Map(elements.map((element) => [element.id, element.id]))
  return elements.map((element) => definitionOf(element.type)?.relink?.(element, kept, board) ?? element)
}
