import { useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import {
  aiConversationsListQueryKey,
  aiConversationsMessagesListInfiniteOptions,
  aiConversationsMessagesListInfiniteQueryKey,
  aiConversationsMessagesListQueryKey,
  type Message,
} from '@blacksmith/api'
import { conversationThreadRequest } from './conversation-thread'

/**
 * The keys any mutation that changes a thread's messages must
 * invalidate: both message-list shapes, plus the conversation list
 * whose preview quotes the latest message. Shared so the three
 * message mutations can't drift apart on what they refresh.
 */
export function conversationMessagesInvalidationKeys(id: string) {
  return [
    aiConversationsMessagesListInfiniteQueryKey({
      path: { conversation_id: id },
    }),
    aiConversationsMessagesListQueryKey({ path: { conversation_id: id } }),
    aiConversationsListQueryKey(),
  ]
}

/**
 * Prefix matching every conversation's message list, paged or not.
 * For a mutation that posts into a thread the caller cannot name —
 * e.g. accepting a sprint posts into the project's `#planning`
 * channel — only the lists currently mounted actually refetch.
 */
export function allConversationMessagesQueryKeyPrefix() {
  return [{ _id: 'aiConversationsMessagesList' }] as const
}

export interface UseMessagesResult {
  messages: Message[]
  isLoading: boolean
  isFetchingOlder: boolean
  hasOlder: boolean
  fetchOlder: () => void
  error: Error | null
}

/**
 * Infinite-paginated message stream. Backend returns newest-first; this
 * hook flattens all loaded pages and reverses, so the returned array is
 * chronological (oldest → newest). Page 1 always carries the latest
 * reply, so new turns appear without needing to load more pages.
 */
export function useMessages(conversationId: string | undefined): UseMessagesResult {
  const query = useInfiniteQuery({
    ...aiConversationsMessagesListInfiniteOptions(conversationThreadRequest(conversationId ?? '')),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (!lastPage.next) return undefined
      try {
        const url = new URL(lastPage.next)
        const page = url.searchParams.get('page')
        return page ? Number(page) : undefined
      } catch {
        return undefined
      }
    },
    enabled: !!conversationId,
  })

  const messages = useMemo<Message[]>(() => {
    const pages = query.data?.pages ?? []
    return pages.flatMap((p) => p.results).reverse()
  }, [query.data])

  return {
    messages,
    isLoading: query.isLoading,
    isFetchingOlder: query.isFetchingNextPage,
    hasOlder: !!query.hasNextPage,
    fetchOlder: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage()
    },
    error: query.error,
  }
}
