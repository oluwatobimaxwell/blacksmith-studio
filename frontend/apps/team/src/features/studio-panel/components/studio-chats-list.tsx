import { RecordList } from '@blacksmith/ui-kit'
import type { StudioPanelHistoryState } from '../hooks/use-studio-panel-history'
import type { StudioPanelState } from '../hooks/use-studio-panel'
import { ChatsEmptyState } from './chats-empty-state'
import { ChatsUnmatched } from './chats-unmatched'
import { StudioChatsRow } from './studio-chats-row'

const PAGE_SIZE = 30

interface Props {
  history: StudioPanelHistoryState
  panel: StudioPanelState
  /** After a chat is opened from the list. */
  onOpened: () => void
}

/** The sidebar's chats that match the search, latest first, more coming in as the list is scrolled. */
export function StudioChatsList({ history, panel, onOpened }: Props) {
  if (history.isUnmatched) {
    return <ChatsUnmatched query={history.query} />
  }
  return (
    <RecordList
      isFrameless
      items={history.matches}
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
