import { useStudioPanelHistory } from '../hooks/use-studio-panel-history'
import type { StudioPanelState } from '../hooks/use-studio-panel'
import type { ReactNode } from 'react'
import { ChatsSearch } from './chats-search'
import { ChatsSidebarBody } from './chats-sidebar-body'
import { StudioChatsList } from './studio-chats-list'
import { StudioPanelDeleteConfirm } from './studio-panel-delete-confirm'

interface Props {
  projectId: string
  panel: StudioPanelState
  /** The tabs between the plain chats and the code's. */
  tabs: ReactNode
  /** The project's pages, under New chat. */
  pages: ReactNode
  onOpened: () => void
}

/** The sidebar on the code: the person's studio chats, and starting one. */
export function CodeChats({ projectId, panel, tabs, pages, onOpened }: Props) {
  const history = useStudioPanelHistory(projectId, panel)
  return (
    <>
      <ChatsSidebarBody
        tabs={tabs}
        pages={pages}
        onNew={() => {
          panel.startNew()
          onOpened()
        }}
        search={
          <ChatsSearch
            query={history.query}
            onChange={history.setQuery}
            placeholder="Search chats by title or branch"
          />
        }
      >
        <StudioChatsList history={history} panel={panel} onOpened={onOpened} />
      </ChatsSidebarBody>
      <StudioPanelDeleteConfirm chats={panel} />
    </>
  )
}
