import { useContext } from 'react'
import { FlowRoomContext } from '../context/flow-room-context'

/** Whether this ticket is done with its stage and waits for room in the next. */
export function useWaitsForRoom(taskId: string): boolean {
  return useContext(FlowRoomContext).has(taskId)
}
