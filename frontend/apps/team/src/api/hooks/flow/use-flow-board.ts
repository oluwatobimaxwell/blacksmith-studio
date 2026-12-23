import { useMemo } from 'react'
import { flowBoardRetrieveOptions, useApiQuery } from '@blacksmith/api'
import { isFlowBoard, newestBoard, useSprintChannel } from '@blacksmith/common/live'
import { lastMatching } from '@blacksmith/common/realtime'

/** A Flow board's columns, limits and waits, kept current by the project's channel: whichever of the board fetched and
 *  the board sent live the server read last. */
export function useFlowBoard(projectId: string | undefined) {
  const query = useApiQuery({
    ...flowBoardRetrieveOptions({ path: { project_id: projectId ?? '' } }),
    enabled: !!projectId,
  })
  const messages = useSprintChannel(projectId ?? '')
  const data = useMemo(
    () => newestBoard(query.data, lastMatching(messages, isFlowBoard)?.board),
    [messages, query.data],
  )
  return { ...query, data }
}
