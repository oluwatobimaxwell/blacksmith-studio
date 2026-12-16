import {
  aiConversationsListQueryKey,
  aiConversationsMessagesListInfiniteQueryKey,
  aiConversationsMessagesListQueryKey,
  aiConversationsMessagesPartialUpdateMutation,
  useApiMutation,
} from '@blacksmith/api'

/**
 * PATCHes the text of one's own message in a person-to-person DM. The
 * backend rejects edits of agent turns or someone else's message.
 *
 * Invalidates the conversation's message list (so the edited text +
 * "edited" marker land) and the channels list (a preview may change if
 * the edited message was the latest).
 */
export function useEditMessage(conversationId: string | undefined) {
  const id = conversationId ?? ''
  const mutation = useApiMutation({
    ...aiConversationsMessagesPartialUpdateMutation(),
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
    mutate: (
      { messageId, content }: { messageId: string; content: string },
      callbacks?: Parameters<typeof mutation.mutate>[1],
    ) => mutation.mutate({ path: { conversation_id: id, message_id: messageId }, body: { content } }, callbacks),
  }
}
