import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import type { ChatSource } from '@/features/studio-panel'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useStableCallback, useTransitionNavigate } from '@/shared/hooks'

/** The studio's chat, named in its path: `/studio/:sessionId`, or a plain chat, `/studio/chats/:chatId`. Turning to another goes straight to that chat, shown as
 *  it was last left, the one being left staying on screen until it is drawn, `isSwitching` meanwhile. */
export function useStudioChatRoute(): ChatSource & { isSwitching: boolean; plainChatId: string | null } {
  const { sessionId = '', chatId = null } = useParams<{ sessionId: string; chatId: string }>()
  const { isPending, navigate } = useTransitionNavigate()
  const p = useBuildPath()
  const show = useStableCallback((next: string) =>
    navigate(next ? p.build(Path.ProjectStudioChat, { sessionId: next }) : p.build(Path.ProjectStudio)),
  )
  return useMemo(
    () => ({ sessionId, show, isSwitching: isPending, plainChatId: chatId }),
    [sessionId, show, isPending, chatId],
  )
}
