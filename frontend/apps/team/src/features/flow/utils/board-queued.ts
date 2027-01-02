import type { FlowBoard, FlowQueued } from '@blacksmith/api'

/** The board's stage queues, or none when it came from a server older than them (a deploy still rolling out, or a
 *  board pushed live by a worker not yet restarted). */
export function boardQueued(board: FlowBoard): readonly FlowQueued[] {
  return (board as Partial<FlowBoard>).queued ?? []
}
