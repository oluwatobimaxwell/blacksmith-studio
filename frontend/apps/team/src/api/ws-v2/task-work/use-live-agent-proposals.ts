import { useMemo } from 'react'
import { ChannelKind, EventType, useWebsocket } from '@blacksmith/common/realtime'
import { chatScope, useChatAgentProposals, type ChatTarget } from '@/api/hooks/chat'
import type { AgentProposalEvent } from './types'
import { liveAgentProposals } from './utils/live-agent-proposals'

/** Among the project's other chats, enough to hold this one's latest. */
const HISTORY = 50

/** The changes the chat's agent proposed, newest first, kept current by the project's channel. */
export function useLiveAgentProposals(projectId: string, target: ChatTarget) {
  const fetched = useChatAgentProposals(target)
  const scope = useMemo(() => chatScope(target), [target])
  const { messages } = useWebsocket<AgentProposalEvent, never>(
    ChannelKind.Project,
    projectId,
    EventType.AgentProposal,
    { limit: HISTORY, where: scope },
  )
  return useMemo(() => liveAgentProposals(fetched, messages), [fetched, messages])
}
