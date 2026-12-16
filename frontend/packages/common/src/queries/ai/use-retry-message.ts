import {
  aiAgentsListQueryKey,
  aiConversationsListQueryKey,
  aiConversationsMessagesListInfiniteQueryKey,
  aiConversationsMessagesListQueryKey,
  aiConversationsMessagesRetryMutation,
  aiConversationsRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'
import { notificationCountsQueryKeyPrefix } from '../notifications'

/**
 * Re-runs the agent against a message that never got a reply. The
 * backend resumes the saved message instead of sending a new one, so
 * this never duplicates the bubble. `content` rewrites the text first.
 *
 * Invalidates the same surfaces as sending — a successful retry
 * produces a real assistant turn just like a send does.
 */
export function useRetryMessage(conversationId: string | undefined) {
  const id = conversationId ?? ''
  const mutation = useApiMutation({
    ...aiConversationsMessagesRetryMutation(),
    invalidateKeys: [
      aiConversationsMessagesListInfiniteQueryKey({
        path: { conversation_id: id },
      }),
      aiConversationsMessagesListQueryKey({
        path: { conversation_id: id },
      }),
      aiConversationsRetrieveQueryKey({ path: { id } }),
      aiConversationsListQueryKey(),
      aiAgentsListQueryKey(),
      notificationCountsQueryKeyPrefix(),
    ],
  })

  return {
    ...mutation,
    mutate: (
      { messageId, content }: { messageId: string; content?: string },
      callbacks?: Parameters<typeof mutation.mutate>[1],
    ) =>
      mutation.mutate(
        {
          path: { conversation_id: id, message_id: messageId },
          body: { content: content ?? '' },
        },
        callbacks,
      ),
  }
}
