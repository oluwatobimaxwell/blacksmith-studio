import { useMemo } from 'react'
import { chatScope, useChatPrStatus, type ChatTarget } from '@/api/hooks/chat'
import { useTaskLiveMessages } from './use-task-live-messages'
import { livePrStatus } from './utils/live-pr-status'

/** The ticket's or the chat's pull request and CI checks, kept current by the project's channel. */
export function useLivePrStatus(projectId: string, target: ChatTarget) {
  const fetched = useChatPrStatus(target)
  const scope = useMemo(() => chatScope(target), [target])
  const messages = useTaskLiveMessages(projectId, scope)
  return useMemo(() => livePrStatus(fetched, messages, scope), [fetched, messages, scope])
}
