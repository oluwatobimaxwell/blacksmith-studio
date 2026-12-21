import { useQueryClient } from '@tanstack/react-query'
import type { Callbacks } from '@blacksmith/common/utils'
import { newChatActions } from '@/stores'
import type { ChatTarget } from '../chat/chat-target'
import { listMadeChat } from './list-made-chat'
import { AGENT_SESSION_KIND } from './session-kind'
import { useStartProjectSession } from './use-start-project-session'

/** Making a project's new code chat when its first message goes, as its draft has it (the id it was shown with, its
 *  base branch and apps), and listed at once, so the studio finds it before the list is read again. A chat made
 *  already goes straight on. */
export function useMakeNewChat(target: ChatTarget) {
  const projectId = target.kind === 'session' ? target.projectId : ''
  const starting = useStartProjectSession(projectId, AGENT_SESSION_KIND)
  const queryClient = useQueryClient()
  return (callbacks: Callbacks<void>) => {
    const draft = target.kind === 'session' ? newChatActions.unmade(target.sessionId) : null
    if (!draft) return callbacks.onSuccess?.()
    starting.start(
      { id: draft.id, baseBranch: draft.base, appIds: draft.apps.map((app) => app.id) },
      {
        onSuccess: (made) => {
          listMadeChat(queryClient, projectId, made)
          newChatActions.made(made.id)
          callbacks.onSuccess?.()
        },
        onError: callbacks.onError,
      },
    )
  }
}
