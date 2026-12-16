import { useStudioPlainChats } from '../hooks/use-studio-plain-chats'
import type { ReactNode } from 'react'
import { ChatsSearch } from './chats-search'
import { ChatsSidebarBody } from './chats-sidebar-body'
import { PlainChatsList } from './plain-chats-list'
import { StudioPanelDeleteConfirm } from './studio-panel-delete-confirm'

interface Props {
  projectId: string
  /** The tabs between the plain chats and the code's. */
  tabs: ReactNode
  onOpened: () => void
}

/** The sidebar on the plain chats: the person's chats with the agent, and starting one. */
export function PlainChats({ projectId, tabs, onOpened }: Props) {
  const chats = useStudioPlainChats(projectId)
  return (
    <>
      <ChatsSidebarBody
        tabs={tabs}
        onNew={() => {
          chats.startNew()
          onOpened()
        }}
        isStarting={chats.isStarting}
        search={<ChatsSearch query={chats.query} onChange={chats.setQuery} placeholder="Search chats by title" />}
      >
        <PlainChatsList chats={chats} onOpened={onOpened} />
      </ChatsSidebarBody>
      <StudioPanelDeleteConfirm chats={chats} description="Everything said in it goes, for good." />
    </>
  )
}
