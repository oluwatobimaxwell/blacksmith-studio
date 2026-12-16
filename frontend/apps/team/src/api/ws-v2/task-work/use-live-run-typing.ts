import { useMemo } from 'react'
import { ChannelKind, EventType, useWebsocket } from '@blacksmith/common/realtime'
import type { TaskTypingEvent } from './types'
import { liveTyping } from './utils/live-typing'
import type { RunScope } from './utils/run-scope'

/** Only the latest word per run matters; a short history is plenty. */
const HISTORY = 20

/** What each of a ticket's or a project session's runs is writing right now, by run id. */
export function useLiveRunTyping(projectId: string, scope: RunScope): Record<string, string> {
  const { messages } = useWebsocket<TaskTypingEvent, never>(ChannelKind.Project, projectId, EventType.TaskTyping, {
    limit: HISTORY,
    where: scope,
  })
  return useMemo(() => liveTyping(messages, scope), [messages, scope])
}
