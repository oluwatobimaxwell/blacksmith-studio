import { useContext } from 'react'
import type { FlowQueued } from '@blacksmith/api'
import { FlowRoomContext } from '../context/flow-room-context'

/** How this ticket waits for room: in a stage's queue (`queued`), or done with its stage while the next is full. */
export function useWaitsForRoom(taskId: string): { queued: FlowQueued | undefined; hinted: boolean } {
  const room = useContext(FlowRoomContext)
  return { queued: room.queued.get(taskId), hinted: room.hinted.has(taskId) }
}
