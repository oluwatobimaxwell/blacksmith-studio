import { RecordList } from '@blacksmith/ui-kit'
import type { StudioPlainChats } from '../hooks/use-studio-plain-chats'
import { ChatsEmptyState } from './chats-empty-state'
import { ChatsSidebarRow } from './chats-sidebar-row'

interface Props {
  chats: StudioPlainChats
  /** After a chat is opened from the list. */
  onOpened: () => void
}

/** The sidebar's plain chats, latest first, older ones coming in as the list is scrolled. */
export function PlainChatsList({ chats, onOpened }: Props) {
  return (
    <RecordList
      isFrameless
      items={chats.chats}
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
