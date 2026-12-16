import { Box, VStack } from '@chakra-ui/react'
import { RecordList, Text } from '@blacksmith/ui-kit'
import type { PlainChatPanel } from '../hooks/use-plain-chat-panel'
import { usePlainChatHistory } from '../hooks/use-plain-chat-history'
import { ChatsEmptyState } from './chats-empty-state'
import { PlainChatHistoryRow } from './plain-chat-history-row'

/** The person's plain chats on the project, in the panel in place of the chat, grouped by the day each was last
 *  active, the latest first, older ones loading as the last day is scrolled to: one opens back in the panel, or is
 *  deleted once confirmed. */
export function PlainChatHistory({ panel }: { panel: PlainChatPanel }) {
  const days = usePlainChatHistory(panel.chats)
  if (panel.chats.length === 0) {
    return (
      <RecordList items={[]} isLoading={panel.isLoading} emptyState={<ChatsEmptyState />} renderItem={() => null} />
    )
  }
  return (
    <VStack align="stretch" spacing="lg" px="md" py="md">
      {days.map((day, index) => {
        const isLast = index === days.length - 1
        return (
          <Box key={day.label}>
            <Text variant="eyebrow" px="md" mb="xs">
              {day.label}
            </Text>
            <RecordList
              items={day.items}
              getItemKey={(chat) => chat.id}
              renderItem={(chat) => (
                <PlainChatHistoryRow
                  chat={chat}
                  isCurrent={chat.id === panel.chat?.id}
                  onOpen={() => panel.select(chat.id)}
                  onDelete={() => panel.askToDelete(chat.id)}
                />
              )}
              {...(isLast && {
                paging: 'scroll' as const,
                hasMore: panel.more.hasMore,
                isLoadingMore: panel.more.isLoadingMore,
                onLoadMore: panel.more.loadMore,
              })}
            />
          </Box>
        )
      })}
    </VStack>
  )
}
