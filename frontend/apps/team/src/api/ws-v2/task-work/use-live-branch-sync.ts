import { useMemo } from 'react'
import { chatScope, useChatBranchSync, type ChatTarget } from '@/api/hooks/chat'
import { useTaskLiveMessages } from './use-task-live-messages'
import { liveBranchSync } from './utils/live-branch-sync'

/** The ticket's or the chat's machine against its branch on GitHub, kept current by the project's channel. */
export function useLiveBranchSync(projectId: string, target: ChatTarget) {
  const fetched = useChatBranchSync(target)
  const scope = useMemo(() => chatScope(target), [target])
  const messages = useTaskLiveMessages(projectId, scope)
  return useMemo(() => liveBranchSync(fetched, messages, scope), [fetched, messages, scope])
}
