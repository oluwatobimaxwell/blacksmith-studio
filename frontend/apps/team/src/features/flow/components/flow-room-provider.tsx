import type { ReactNode } from 'react'
import { FlowRoomContext } from '../context/flow-room-context'
import { useProjectFlowRoom } from '../hooks/use-project-flow-room'

/** Gives everything in a project where its tickets wait for room (`useWaitsForRoom`). */
export function FlowRoomProvider({ projectId, children }: { projectId: string; children: ReactNode }) {
  const room = useProjectFlowRoom(projectId)
  return <FlowRoomContext.Provider value={room}>{children}</FlowRoomContext.Provider>
}
