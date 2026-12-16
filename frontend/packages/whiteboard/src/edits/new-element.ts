import type { BoardElement } from '../model/board-element'
import { definitionOf } from '../registry/element-registry'
import type { CanvasNewElement } from './canvas-edit'

/** Where an added element is asked to go, kept apart from the element itself. */
export interface Placing {
  row?: number
  col?: number
  in?: string
  about?: string
  byHand: boolean
}

/** An added element as its type makes one, with the agent's fields over it, and where it is asked to go. */
export function newElement(raw: CanvasNewElement): { element: BoardElement; placing: Placing } {
  const { row, col, in: within, about, ...fields } = raw
  const made = definitionOf(fields.type)?.create(fields.id, { x: 0, y: 0 }) ?? { id: fields.id, type: fields.type }
  return {
    element: { x: 0, y: 0, ...made, ...fields } as BoardElement,
    placing: { row, col, in: within, about, byHand: typeof fields.x === 'number' && typeof fields.y === 'number' },
  }
}
