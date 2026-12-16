import { useMemo } from 'react'
import { useProjectSessions } from '@/api/hooks/project-sessions'
import { AGENT_SESSION_KIND } from '@/features/agent-worker'
import { useStudioGo } from '@/stores'

/** A code chat started from a plain chat, as a pick: its title, when it started, and opening it in the studio. */
export interface CodeChatPick {
  id: string
  title: string
  startedAt: string
  onOpen: () => void
}

/** The person's code chats started from the plain chat `chatId`, the latest first; none without one. */
export function useCodeChatPicks(projectId: string, chatId: string | null): CodeChatPick[] {
  const { sessions } = useProjectSessions(chatId ? projectId : '', AGENT_SESSION_KIND)
  const go = useStudioGo()
  return useMemo(
    () =>
      chatId
        ? sessions
            .filter((session) => session.origin_conversation?.id === chatId)
            .map((session) => ({
              id: session.id,
              title: session.title || 'New chat',
              startedAt: session.created_at,
              onOpen: () => go(session.id),
            }))
        : [],
    [sessions, chatId, go],
  )
}
