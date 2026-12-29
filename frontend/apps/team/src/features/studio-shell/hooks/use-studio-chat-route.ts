import { useMemo } from 'react'
import { useMatch, useParams } from 'react-router-dom'
import type { ChatSource } from '@/features/studio-panel'
import { Path } from '@/router/paths'
import { useRouteFlag } from '@/shared/hooks/use-route-flag'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useStableCallback, useTransitionNavigate } from '@/shared/hooks'

interface StudioChatRoute extends ChatSource {
  isSwitching: boolean
  plainChatId: string | null
  /** At `/studio/chats`: the project's new plain chat. */
  isNewPlainChat: boolean
  /** On one of the studio's own pages, rather than another page beside its sidebar. */
  isInStudio: boolean
}

/** The studio's chat, named in its path: `/studio/:sessionId`, or a plain chat, `/studio/chats/:chatId`; `/new`
 *  for a new code chat and `/studio/chats` for a new plain chat. Turning to another goes straight to that chat, shown
 *  as it was last left, the one being left staying on screen until it is drawn, `isSwitching` meanwhile. */
export function useStudioChatRoute(): StudioChatRoute {
  const { sessionId = '', chatId = null } = useParams<{ sessionId: string; chatId: string }>()
  const isNewPlainChat = useMatch(Path.ProjectStudioPlainChats) !== null
  const isInStudio = useRouteFlag('isStudio')
  const { isPending, navigate } = useTransitionNavigate()
  const p = useBuildPath()
  const show = useStableCallback((next: string, options?: { replace?: boolean }) =>
    navigate(next ? p.build(Path.ProjectStudioChat, { sessionId: next }) : p.build(Path.ProjectStudio), options),
  )
  return useMemo(
    () => ({
      sessionId,
      show,
      isSwitching: isPending,
      plainChatId: chatId,
      isNewPlainChat,
      isInStudio,
      isShown: isInStudio,
    }),
    [sessionId, show, isPending, chatId, isNewPlainChat, isInStudio],
  )
}
