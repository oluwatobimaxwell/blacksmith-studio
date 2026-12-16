import { useMemo } from 'react'
import { ChannelKind, EventType, useWebsocket } from '@blacksmith/common/realtime'
import { useKeptById } from '@blacksmith/common/hooks'
import { useActiveRuns } from '@/api/hooks/tasks/use-active-runs'
import type { ActiveRun } from '@blacksmith/common/queries/tasks'
import type { TaskLiveEvent } from './types'
import { liveActiveRuns } from './utils/live-active-runs'

const runKey = (run: ActiveRun) => run.runId

/** Who is working on the project, as it happens. */
export function useLiveActiveRuns(projectId: string) {
  const { data, isLoading } = useActiveRuns(projectId)
  // Only the newest snapshot: every other TaskLive message is a ticket or a
  // sprint list, and would redraw every page's header for nothing.
  const { messages } = useWebsocket<TaskLiveEvent, never>(ChannelKind.Project, projectId, EventType.TaskLive, {
    limit: 1,
    where: { action: 'working' },
  })
  const fresh = useMemo(() => liveActiveRuns(data, messages), [data, messages])
  // A run that did not change keeps its object, and an unchanged snapshot its list.
  const runs = useKeptById(fresh, runKey) as ActiveRun[]
  return { runs, isLoading }
}
