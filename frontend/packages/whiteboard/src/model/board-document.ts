import type { BoardElement } from './board-element'

/** A board as it is kept: each element by its id, and their order from back to front. */
export interface BoardDocument {
  v: 1
  elements: Record<string, BoardElement>
  order: string[]
}

export const EMPTY_BOARD: BoardDocument = { v: 1, elements: {}, order: [] }
