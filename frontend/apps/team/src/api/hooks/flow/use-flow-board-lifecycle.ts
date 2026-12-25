import { useMemo } from 'react'
import { isFlowLifecycleOfAny, liveLifecycle, useFlowLifecycleChannel } from '@blacksmith/common/live'

/** Every run the board's tickets set off, as the project's channel last sent it. Nothing is fetched: what ran before
 *  the channel's history is not here. */
export function useFlowBoardLifecycle(projectId: string, taskIds: ReadonlySet<string>) {
  const events = useFlowLifecycleChannel(projectId)
  return useMemo(() => {
    const ofBoard = events.filter(isFlowLifecycleOfAny(taskIds))
    return liveLifecycle([], ofBoard)
  }, [events, taskIds])
}
