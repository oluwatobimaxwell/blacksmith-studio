import { RecordList } from '@blacksmith/ui-kit'
import type { StudioPlainChats } from '../hooks/use-studio-plain-chats'
import { ChatsEmptyState } from './chats-empty-state'
import { ChatsSidebarRow } from './chats-sidebar-row'
import { ChatsUnmatched } from './chats-unmatched'

interface Props {
  chats: StudioPlainChats
  /** After a chat is opened from the list. */
  onOpened: () => void
}

/** The sidebar's plain chats that match the search, latest first, older ones coming in as the list is scrolled. */
export function PlainChatsList({ chats, onOpened }: Props) {
  if (chats.isUnmatched) return <ChatsUnmatched query={chats.query} />
  return (
    <RecordList
      isFrameless
      items={chats.matches}
      isLoading={chats.isLoading}
      skeletonRows={8}
      emptyState={<ChatsEmptyState />}
      paging="scroll"
      hasMore={chats.hasMore}
      isLoadingMore={chats.isLoadingMore}
      onLoadMore={chats.loadMore}
      getItemKey={(chat) => chat.id}
      renderItem={(chat) => {
        const isCurrent = chat.id === chats.chatId
        return (
          <ChatsSidebarRow
            title={chat.title || 'New chat'}
            isCurrent={isCurrent}
            isMenuPinned={isCurrent}
            onOpen={() => {
              chats.open(chat.id)
              onOpened()
            }}
            onDelete={() => chats.askToDelete(chat.id)}
          />
        )
      }}
    />
  )
}
