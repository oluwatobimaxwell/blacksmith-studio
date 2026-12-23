import { useMemo } from 'react'
import { flowBoardRetrieveOptions, useApiQuery } from '@blacksmith/api'
import { isFlowBoard, useSprintChannel } from '@blacksmith/common/live'
import { lastMatching } from '@blacksmith/common/realtime'

/** A Flow board's columns, limits and waits, kept current by the project's channel. */
export function useFlowBoard(projectId: string | undefined) {
  const query = useApiQuery({
    ...flowBoardRetrieveOptions({ path: { project_id: projectId ?? '' } }),
    enabled: !!projectId,
  })
  const messages = useSprintChannel(projectId ?? '')
  const data = useMemo(() => lastMatching(messages, isFlowBoard)?.board ?? query.data, [messages, query.data])
  return { ...query, data }
}
