import { EMPTY_BOARD, type BoardDocument } from './board-document'
import type { BoardElement } from './board-element'

/** A board holding just these elements, in this order. */
export const boardOf = (elements: readonly BoardElement[]): BoardDocument => ({
  ...EMPTY_BOARD,
  elements: Object.fromEntries(elements.map((element) => [element.id, element])),
  order: elements.map((element) => element.id),
})
