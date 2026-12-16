import { useMemo } from 'react'
import { ChannelKind, EventType, useWebsocket } from '@blacksmith/common/realtime'
import { chatScope, useChatServerCommands, type ChatTarget } from '@/api/hooks/chat'
import type { ServerCommandEvent } from './types'
import { liveServerCommands } from './utils/live-server-commands'

/** Among the project's other chats, enough to hold this one's latest. */
const HISTORY = 50

/** The chat's commands for the server, newest first, kept current by the project's channel. */
export function useLiveServerCommands(projectId: string, target: ChatTarget) {
  const fetched = useChatServerCommands(target)
  const scope = useMemo(() => chatScope(target), [target])
  const { messages } = useWebsocket<ServerCommandEvent, never>(
    ChannelKind.Project,
    projectId,
    EventType.ServerCommand,
    { limit: HISTORY, where: scope },
  )
  return useMemo(() => liveServerCommands(fetched, messages), [fetched, messages])
}
