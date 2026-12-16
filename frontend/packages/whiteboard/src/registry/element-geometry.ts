import type { BoardDocument } from '../model/board-document'
import type { BoardElement } from '../model/board-element'
import { contains, type Point, type Rect } from '../model/geometry'
import { definitionOf } from './element-registry'

/** The box an element takes, by its type's own rule, or none for a type no board knows. */
export const boundsOfElement = (element: BoardElement, board: BoardDocument): Rect | null =>
  definitionOf(element.type)?.bounds(element, board) ?? null

/** Whether a point lands on an element, by its type's own rule. */
export function hits(element: BoardElement, point: Point, board: BoardDocument) {
  const definition = definitionOf(element.type)
  if (!definition) return false
  return definition.hit ? definition.hit(element, point, board) : contains(definition.bounds(element, board), point)
}

/** An element moved by a distance, by its type's own rule. */
export function movedElement(element: BoardElement, dx: number, dy: number): BoardElement {
  const move = definitionOf(element.type)?.move
  return move ? move(element, dx, dy) : { ...element, x: element.x + dx, y: element.y + dy }
}

/** The box an element's words, or one part of them, are typed in. */
export function wordsBoxOf(element: BoardElement, board: BoardDocument, part?: string | null): Rect | null {
  const definition = definitionOf(element.type)
  return definition?.words?.box?.(element, board, part ?? undefined) ?? boundsOfElement(element, board)
}
