import type { FlowBoard, FlowQueued } from '@blacksmith/api'

import { boardQueued } from './board-queued'

/** Where the open Flow board's tickets wait for room: each stage's queue, by ticket, and the tickets done with their
 *  stage while the next is full (`hinted`), whether or not a move was asked. */
export interface FlowRoom {
  queued: ReadonlyMap<string, FlowQueued>
  hinted: ReadonlySet<string>
}

export const NO_FLOW_ROOM: FlowRoom = { queued: new Map(), hinted: new Set() }

export function flowRoom(board: FlowBoard | undefined): FlowRoom {
  if (!board) return NO_FLOW_ROOM
  return {
    queued: new Map(boardQueued(board).map((entry) => [entry.task_id, entry])),
    hinted: new Set(board.waiting_for_room),
  }
}
