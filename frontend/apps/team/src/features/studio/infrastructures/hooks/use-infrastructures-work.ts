import { useMemo } from 'react'
import type { AgentProposal } from '@blacksmith/api'
import type { ChatTarget } from '@/api/hooks/chat'
import { infrastructuresWork } from '../utils/infrastructures-work'
import { useChatLogs } from './use-chat-logs'
import { useOpenInfrastructuresTab } from './use-open-infrastructures-tab'

/** The chat's infrastructure work, as its details show it: the changes its agent proposed, as the chat keeps them
 *  live, and the log lines handed to it. */
export function useInfrastructuresWork(target: ChatTarget, proposals: readonly AgentProposal[]) {
  const logs = useChatLogs(target)
  const open = useOpenInfrastructuresTab(target)
  return useMemo(() => infrastructuresWork(proposals, logs, open), [proposals, logs, open])
}
