import { useLayoutEffect } from 'react'
import { newChatActions } from './new-chat-actions'
import { newChatKey, type NewChatKind } from './new-chat-kind'
import { useNewChatsStore, type NewChat } from './new-chats-store'

/** The project's new chat of the kind, given its id once first `isShown`; null until then. */
export function useNewChat(projectId: string, isShown: boolean, kind: NewChatKind): NewChat | null {
  const chat = useNewChatsStore((state) => state.chats[newChatKey(projectId, kind)]) ?? null
  useLayoutEffect(() => {
    if (isShown && !chat && projectId) newChatActions.open(projectId, kind)
  }, [isShown, chat, projectId, kind])
  return chat
}
