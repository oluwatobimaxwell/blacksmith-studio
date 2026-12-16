import { useMemo } from 'react'
import type { TaskMessage } from '@blacksmith/api'
import { ChannelKind, EventType, useWebsocket } from '@blacksmith/common/realtime'
import type { TaskWorkEvent } from './types'
import { liveMessages } from './utils/live-messages'
import type { RunScope } from './utils/run-scope'

/** Enough for a chat's conversation, several runs over. */
const HISTORY = 500

/** A ticket's or a project session's messages to its agents, oldest first, kept current by the project's channel. */
export function useLiveRunMessages(
  projectId: string,
  scope: RunScope,
  dbMessages: readonly TaskMessage[],
): TaskMessage[] {
  const { messages } = useWebsocket<TaskWorkEvent, never>(ChannelKind.Project, projectId, EventType.TaskWork, {
    limit: HISTORY,
    where: scope,
  })
  return useMemo(() => liveMessages(messages, scope, dbMessages), [messages, scope, dbMessages])
}
