import { useDisclosure } from '@blacksmith/ui-kit'
import type { StudioPanelKind } from '../utils/studio-panel-kind'
import { useGoToStudio } from './use-go-to-studio'
import { usePanelView } from './use-panel-view'
import { usePlainChats } from './use-plain-chats'

/** The panel beside a project's pages: open or closed as last left, the person's plain chats with the agent and their
 *  history, and the way to the studio from the chat shown. */
export function usePlainChatPanel(projectId: string, kind: StudioPanelKind) {
  const view = usePanelView()
  const chats = usePlainChats(projectId, view.isOpen)
  const history = useDisclosure()
  const studio = useGoToStudio(projectId, chats.chat?.id ?? null)
  return {
    kind,
    ...view,
    ...chats,
    history,
    studio,
    select: (id: string) => {
      chats.select(id)
      history.onClose()
    },
    startNew: () => {
      chats.startNew()
      history.onClose()
    },
  }
}

export type PlainChatPanel = ReturnType<typeof usePlainChatPanel>
