import type { BoardHandle } from '@blacksmith/whiteboard'

/** A new comment's anchor and quote, for a click at a board point: the element there, by its id and words, or the
 *  spot itself, named by where it is, so the agent can find it on the board. */
export function commentTarget(board: BoardHandle, point: { x: number; y: number }) {
  const element = board.elementAt(point)
  if (element) return { anchor: { element_id: element.id }, quote: element.label }
  const x = Math.round(point.x)
  const y = Math.round(point.y)
  return { anchor: { x, y }, quote: `A spot on the board at (${x}, ${y})` }
}
