import type { BoardDocument } from '../model/board-document'
import type { Point } from '../model/geometry'
import { elementAt } from './hit-test'
import { dotAt } from './join-at'

/** The element an arrow could join under the pointer; the one already shown stays while the pointer is on one of its
 *  dots, which lie half outside it. */
export const hoverTarget = (board: BoardDocument, point: Point, shown: string | null, reach: number) =>
  elementAt(board, point, { connectable: true }) ?? (dotAt(board, shown, point, reach) ? shown : null)
