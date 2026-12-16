import { useMemo, useState } from 'react'
import type { TaskRun } from '@blacksmith/api'
import { ChannelKind, EventType, useWebsocket } from '@blacksmith/common/realtime'
import type { TaskWorkEvent } from './types'
import { LiveRunsTracker } from './utils/live-runs'
import type { RunScope } from './utils/run-scope'

/** Enough for every step of a chat's flow and their activity, several runs over. */
const HISTORY = 500

/** A ticket's or a project session's runs, oldest first, kept current by the project's channel. */
export function useLiveRuns(projectId: string, scope: RunScope, dbRuns: readonly TaskRun[]): TaskRun[] {
  const { messages } = useWebsocket<TaskWorkEvent, never>(ChannelKind.Project, projectId, EventType.TaskWork, {
    limit: HISTORY,
    where: scope,
  })
  // Folds in only what arrived since the last read, instead of the whole buffer each time.
  const [tracker] = useState(() => new LiveRunsTracker())
  return useMemo(() => tracker.read(messages, scope, dbRuns), [tracker, messages, scope, dbRuns])
}
