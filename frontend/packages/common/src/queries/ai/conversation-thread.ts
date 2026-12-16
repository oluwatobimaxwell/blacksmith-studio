import { aiConversationsMessagesListInfiniteQueryKey } from '@blacksmith/api'

// Enough that an onboarding conversation fits on the first page and
// never asks to load older messages.
const MESSAGES_PAGE_SIZE = 50

/**
 * The request an open thread reads its messages with. Owned here so
 * whatever writes into the thread's cache (a live message) names the
 * same entry the thread reads: `setQueryData` matches keys exactly.
 */
export function conversationThreadRequest(conversationId: string) {
  return {
    path: { conversation_id: conversationId },
    query: { page_size: MESSAGES_PAGE_SIZE },
  }
}

export function conversationThreadQueryKey(conversationId: string) {
  return aiConversationsMessagesListInfiniteQueryKey(conversationThreadRequest(conversationId))
}
