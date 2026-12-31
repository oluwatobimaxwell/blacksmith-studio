import { useEffect } from 'react'
import { newChatActions, useNewChat } from '@/stores'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useTransitionNavigate } from '@/shared/hooks'

interface Route {
  plainChatId: string | null
  isNewPlainChat: boolean
}

/** The plain chat the studio shows: the one its path names, or at `/studio/chats` the project's new one, which, made on
 *  its first message, takes its own address in place of the new chat's, so the next new chat is another. Null for a
 *  code chat. */
export function useShownPlainChat(projectId: string, route: Route): string | null {
  const draft = useNewChat(projectId, route.isNewPlainChat, 'plain')
  const { navigate } = useTransitionNavigate()
  const p = useBuildPath()
  const madeId = draft?.isMade ? draft.id : null
  useEffect(() => {
    if (route.isNewPlainChat && madeId)
      navigate(p.build(Path.ProjectStudioPlainChat, { chatId: madeId }), { replace: true })
  }, [route.isNewPlainChat, madeId, navigate, p])
  useEffect(() => {
    if (madeId && route.plainChatId === madeId) newChatActions.forget(madeId)
  }, [madeId, route.plainChatId])
  return route.plainChatId ?? (route.isNewPlainChat ? (draft?.id ?? null) : null)
}
