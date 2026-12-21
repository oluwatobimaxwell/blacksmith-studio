import type { StudioPanelState } from '../hooks/use-studio-panel'
import type { ReactNode } from 'react'
import { ChatsSidebarBody } from './chats-sidebar-body'
import { StudioChatsList } from './studio-chats-list'
import { StudioPanelDeleteConfirm } from './studio-panel-delete-confirm'

interface Props {
  panel: StudioPanelState
  /** The tabs between the plain chats and the code's. */
  tabs: ReactNode
  /** The project's pages, under New chat. */
  pages: ReactNode
  onOpened: () => void
}

/** The sidebar on the code: the person's studio chats, and starting one. */
export function CodeChats({ panel, tabs, pages, onOpened }: Props) {
  return (
    <>
      <ChatsSidebarBody
        tabs={tabs}
        pages={pages}
        onNew={() => {
          panel.startNew()
          onOpened()
        }}
      >
        <StudioChatsList panel={panel} onOpened={onOpened} />
      </ChatsSidebarBody>
      <StudioPanelDeleteConfirm chats={panel} />
    </>
  )
}
