import { useMemo, useState } from 'react'
import type { FlowActionRun, TaskActivityEvent } from '@blacksmith/api'
import { useLiveTaskActivity } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'
import { runsByMove } from '../utils/runs-by-move'

/** Ten to a page across every tab on the ticket, so moving between them does not change the shape of the thing you
 *  are reading. */
export const ACTIVITY_PAGE_SIZE = 10

/** The page of the ticket's activity being read, paged by the server, with each Flow stage run under its move. */
export function useActivityFeed(taskId: string, stageRuns: readonly FlowActionRun[]) {
  const [page, setPage] = useState(1)
  const { projectId } = useCurrentProject()
  const { data, isLoading, errorMessage } = useLiveTaskActivity({
    projectId,
    taskId,
    page,
    pageSize: ACTIVITY_PAGE_SIZE,
  })
  const events = useMemo(() => (data?.results ?? []) as TaskActivityEvent[], [data])
  const runs = useMemo(() => runsByMove(events, stageRuns), [events, stageRuns])
  const total = data?.count ?? 0
  return {
    events,
    runs,
    total,
    page,
    setPage,
    pageCount: Math.max(1, Math.ceil(total / ACTIVITY_PAGE_SIZE)),
    isLoading,
    errorMessage,
  }
}
