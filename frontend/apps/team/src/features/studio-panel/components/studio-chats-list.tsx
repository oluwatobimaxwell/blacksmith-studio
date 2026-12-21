import { RecordList } from '@blacksmith/ui-kit'
import type { StudioPanelState } from '../hooks/use-studio-panel'
import { ChatsEmptyState } from './chats-empty-state'
import { StudioChatsRow } from './studio-chats-row'

const PAGE_SIZE = 30

interface Props {
  panel: StudioPanelState
  /** After a chat is opened from the list. */
  onOpened: () => void
}

/** The sidebar's chats, latest first, more coming in as the list is scrolled. */
export function StudioChatsList({ panel, onOpened }: Props) {
  return (
    <RecordList
      isFrameless
      items={panel.sessions}
      isLoading={panel.isLoadingHistory}
      skeletonRows={8}
      emptyState={<ChatsEmptyState />}
      pageSize={PAGE_SIZE}
      paging="scroll"
      getItemKey={(session) => session.id}
      renderItem={(session) => (
        <StudioChatsRow
          session={session}
          isCurrent={session.id === panel.sessionId}
          onOpen={() => {
            panel.select(session.id)
            onOpened()
          }}
          onDelete={() => panel.askToDelete(session.id)}
        />
      )}
    />
  )
}
