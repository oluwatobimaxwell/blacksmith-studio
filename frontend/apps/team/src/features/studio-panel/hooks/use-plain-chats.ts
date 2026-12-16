import { useFailureToast } from '@blacksmith/common/hooks'
import { useLocalStorage } from '@blacksmith/ui-kit'
import { useDeleteProjectChat, useProjectChats, useStartProjectChat } from '@/api/hooks/project-chats'
import { plainChatKey } from '../utils/panel-keys'
import { useFirstPlainChat } from './use-first-plain-chat'
import { usePanelDelete } from './use-panel-delete'

/** The person's plain chats with the agent on the project: the one shown, the one last open there or else the latest;
 *  starting a new one, and deleting one once confirmed. They are read, and a first started, once the panel opens. */
export function usePlainChats(projectId: string, isOpen: boolean) {
  const failed = useFailureToast()
  const { chats, isLoading, ...more } = useProjectChats(projectId, isOpen)
  const [shownId, setShownId] = useLocalStorage(plainChatKey(projectId), '')
  const starting = useStartProjectChat(projectId)
  const chat = chats.find((each) => each.id === shownId) ?? chats[0] ?? null
  const startNew = () =>
    starting.start({ onSuccess: (started) => setShownId(started.id), onError: failed("Couldn't start a new chat") })
  useFirstPlainChat({ isOpen, isLoading: isLoading || starting.isPending, hasAny: chats.length > 0, start: startNew })
  return {
    chats,
    chat,
    isLoading,
    /** The next page of older chats, as the history is scrolled. */
    more,
    select: setShownId,
    startNew,
    isStarting: starting.isPending,
    ...usePanelDelete(useDeleteProjectChat(), chat?.id ?? null, () => setShownId('')),
  }
}
