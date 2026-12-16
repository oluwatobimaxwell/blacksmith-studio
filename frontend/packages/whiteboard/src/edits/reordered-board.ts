import type { BoardDocument } from '../model/board-document'
import { toBack, toFront } from '../store/order-moves'
import type { CanvasOrder } from './canvas-edit'

/** The board with the agent's elements brought to the front or sent to the back, as people do from an element's menu. */
export function reorderedBoard(board: BoardDocument, order: CanvasOrder | undefined): BoardDocument {
  if (!order?.front?.length && !order?.back?.length) return board
  return { ...board, order: toBack(toFront(board.order, order.front ?? []), order.back ?? []) }
}
