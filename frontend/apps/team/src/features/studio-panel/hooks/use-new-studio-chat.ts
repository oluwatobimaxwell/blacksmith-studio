import { useEffect, useMemo } from 'react'
import type { ProjectSession } from '@blacksmith/api'
import { newStudioSession } from '@/features/studio/utils/new-studio-session'
import { newChatActions, useNewChat } from '@/stores'
import type { ChatSource } from '../utils/chat-source'

/** The project's new code chat, shown where the path names no chat: made on its first message, it stays on screen as
 *  the chat it became, its own address taking the place of the new chat's, and the next new chat is another. */
export function useNewStudioChat(projectId: string, source: ChatSource, sessions: readonly ProjectSession[]) {
  const isShown = !source.sessionId
  const draft = useNewChat(projectId, isShown, 'code')
  const made = draft ? sessions.find((each) => each.id === draft.id) : undefined
  const { show } = source
  useEffect(() => {
    if (isShown && made) show(made.id, { replace: true })
  }, [isShown, made, show])
  const id = draft?.id
  useEffect(() => {
    if (id && source.sessionId === id) newChatActions.forget(id)
  }, [id, source.sessionId])
  return useMemo(
    () => (isShown && draft ? (made ?? newStudioSession(projectId, draft)) : null),
    [isShown, draft, made, projectId],
  )
}
