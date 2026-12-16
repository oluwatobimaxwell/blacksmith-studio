import {
  aiConversationsListQueryKey,
  aiConversationsMessagesDestroyMutation,
  aiConversationsMessagesListInfiniteQueryKey,
  aiConversationsMessagesListQueryKey,
  useApiMutation,
} from '@blacksmith/api'

/**
 * Unsends (soft-deletes) one's own message in a person-to-person DM.
 * The row survives as a tombstone; the backend blanks its content so it
 * never reaches the recipient again.
 *
 * Invalidates the conversation's message list (so the tombstone lands)
 * and the channels list (the preview may change if this was the latest).
 */
export function useUnsendMessage(conversationId: string | undefined) {
  const id = conversationId ?? ''
  const mutation = useApiMutation({
    ...aiConversationsMessagesDestroyMutation(),
    invalidateKeys: [
      aiConversationsMessagesListInfiniteQueryKey({
        path: { conversation_id: id },
      }),
      aiConversationsMessagesListQueryKey({
        path: { conversation_id: id },
      }),
      aiConversationsListQueryKey(),
    ],
  })

  return {
    ...mutation,
    mutate: ({ messageId }: { messageId: string }, callbacks?: Parameters<typeof mutation.mutate>[1]) =>
      mutation.mutate({ path: { conversation_id: id, message_id: messageId } }, callbacks),
  }
}
