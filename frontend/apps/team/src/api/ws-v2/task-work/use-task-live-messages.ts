import { ChannelKind, EventType, useWebsocket } from '@blacksmith/common/realtime'
import type { TaskLiveEvent } from './types'
import type { RunScope } from './utils/run-scope'

/** Among the project's other changes, enough to hold this chat's latest. */
const HISTORY = 200

/** What the project's channel sent about one ticket's or chat's work: its pull request, its machine's branch, and the
 *  rest. */
export function useTaskLiveMessages(projectId: string, scope: RunScope) {
  return useWebsocket<TaskLiveEvent, never>(ChannelKind.Project, projectId, EventType.TaskLive, {
    limit: HISTORY,
    where: scope,
  }).messages
}
