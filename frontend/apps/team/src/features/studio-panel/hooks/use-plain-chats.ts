import { useEffect, useMemo } from 'react'
import { useLocalStorage } from '@blacksmith/ui-kit'
import { useDeleteProjectChat, useProjectChats } from '@/api/hooks/project-chats'
import { newChatActions, useNewChat } from '@/stores'
import { plainChatKey } from '../utils/panel-keys'
import { shownPlainChat } from '../utils/shown-plain-chat'
import { usePanelDelete } from './use-panel-delete'

/** The person's plain chats with the agent on the project: the one shown, the one last open there, else the latest, or
 *  the project's new one when it was asked for or there is none yet, made on its first message; turning to the new
 *  one, and deleting one once confirmed. They are read once the panel opens. */
export function usePlainChats(projectId: string, isOpen: boolean) {
  const { chats, isLoading, ...more } = useProjectChats(projectId, isOpen)
  const [shownId, setShownId] = useLocalStorage(plainChatKey(projectId), '')
  const wantsNew = isOpen && !isLoading && (chats.length === 0 || !chats.some((chat) => chat.id === shownId))
  const draft = useNewChat(projectId, wantsNew, 'plain')
  const chat = useMemo(() => shownPlainChat(chats, shownId, draft), [chats, shownId, draft])
  const madeId = draft?.isMade && chats.some((each) => each.id === draft.id) ? draft.id : null
  useEffect(() => {
    if (!madeId) return
    setShownId(madeId)
    newChatActions.forget(madeId)
  }, [madeId, setShownId])
  return {
    chats,
    chat,
    isLoading,
    /** The next page of older chats, as the history is scrolled. */
    more,
    select: setShownId,
    startNew: () => setShownId(newChatActions.open(projectId, 'plain')),
    ...usePanelDelete(useDeleteProjectChat(), chat?.id ?? null, () => setShownId('')),
  }
}
