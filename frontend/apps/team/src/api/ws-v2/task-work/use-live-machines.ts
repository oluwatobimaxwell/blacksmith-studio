import { useMemo } from 'react'
import { ChannelKind, EventType, useWebsocket } from '@blacksmith/common/realtime'
import { chatScope, useChatSandboxes, type ChatTarget } from '@/api/hooks/chat'
import type { SandboxEvent, SandboxReadingEvent } from './types'
import { liveMachines } from './utils/live-machines'

/** Among the project's other tickets, enough to hold this one's latest. */
const HISTORY = 50

/** A ticket's or a project session's sandboxes and each working one's CPU and memory, kept current by the project's
 *  channel. */
export function useLiveMachines(projectId: string, target: ChatTarget) {
  const fetched = useChatSandboxes(target)
  const scope = useMemo(() => chatScope(target), [target])
  const { messages: lists } = useWebsocket<SandboxEvent, never>(ChannelKind.Project, projectId, EventType.Sandbox, {
    limit: HISTORY,
    where: scope,
  })
  const { messages: readings } = useWebsocket<SandboxReadingEvent, never>(
    ChannelKind.Project,
    projectId,
    EventType.SandboxReading,
    { limit: HISTORY, where: scope },
  )
  return useMemo(() => liveMachines(fetched, lists, readings, scope), [fetched, lists, readings, scope])
}
