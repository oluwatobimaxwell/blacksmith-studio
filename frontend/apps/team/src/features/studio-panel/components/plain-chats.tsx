import { useStudioPlainChats } from '../hooks/use-studio-plain-chats'
import type { ReactNode } from 'react'
import { ChatsSidebarBody } from './chats-sidebar-body'
import { PlainChatsList } from './plain-chats-list'
import { StudioPanelDeleteConfirm } from './studio-panel-delete-confirm'

interface Props {
  projectId: string
  /** The project's pages, under New chat. */
  pages: ReactNode
  onOpened: () => void
}

/** The sidebar on the plain chats: the person's chats with the agent, and starting one. */
export function PlainChats({ projectId, pages, onOpened }: Props) {
  const chats = useStudioPlainChats(projectId)
  return (
    <>
      <ChatsSidebarBody
        pages={pages}
        onNew={() => {
          chats.startNew()
          onOpened()
        }}
      >
        <PlainChatsList chats={chats} onOpened={onOpened} />
      </ChatsSidebarBody>
      <StudioPanelDeleteConfirm chats={chats} description="Everything said in it goes, for good." />
    </>
  )
}
