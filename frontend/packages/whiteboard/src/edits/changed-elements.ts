import type { BoardDocument } from '../model/board-document'
import type { BoardElement } from '../model/board-element'
import { movedElement } from '../registry/element-geometry'
import { carriedIds } from '../tools/carried-ids'
import type { CanvasChange } from './canvas-edit'

/** The agent's changes made to the board's elements: its fields set, and a new `x` and `y` made a move as a person's
 *  drag makes it, so a group carries what it holds. */
export function changedElements(board: BoardDocument, changes: readonly CanvasChange[]): BoardElement[] {
  const changed = new Map<string, BoardElement>()
  const current = (id: string) => changed.get(id) ?? board.elements[id]
  for (const { id, x, y, ...fields } of changes) {
    const element = current(id)
    if (!element) continue
    changed.set(id, { ...element, ...fields } as BoardElement)
    if (typeof x !== 'number' || typeof y !== 'number') continue
    const [dx, dy] = [x - element.x, y - element.y]
    for (const carried of carriedIds(board, [id])) changed.set(carried, movedElement(current(carried)!, dx, dy))
  }
  return [...changed.values()]
}
