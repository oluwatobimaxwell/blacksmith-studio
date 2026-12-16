import type { BoardDocument } from '../model/board-document'
import type { BoardElement, SomeElement } from '../model/board-element'
import { definitionOf } from '../registry/element-registry'

/** The board with these elements in it, any new one put in front, or behind everything when its type says so. */
export function withElements(board: BoardDocument, elements: readonly SomeElement[]): BoardDocument {
  const added = elements.filter((element) => !board.elements[element.id])
  const isBehind = (element: SomeElement) => !!definitionOf(element.type)?.behind
  return {
    ...board,
    elements: {
      ...board.elements,
      ...Object.fromEntries(elements.map((element) => [element.id, element as BoardElement])),
    },
    order: [
      ...added.filter(isBehind).map((element) => element.id),
      ...board.order,
      ...added.filter((element) => !isBehind(element)).map((element) => element.id),
    ],
  }
}
