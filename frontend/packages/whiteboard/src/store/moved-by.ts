import type { BoardDocument } from '../model/board-document'
import type { BoardElement } from '../model/board-element'
import { movedElement } from '../registry/element-geometry'
import { carriedIds } from '../tools/carried-ids'

/** The elements named and what they carry, each unlocked one moved by a distance: how a drag, a nudge and the agent all
 *  move things. */
export function movedBy(board: BoardDocument, ids: readonly string[], dx: number, dy: number): BoardElement[] {
  return carriedIds(board, ids)
    .map((id) => board.elements[id])
    .filter((element): element is BoardElement => !!element && !element.locked)
    .map((element) => movedElement(element, dx, dy))
}
