import { useContext } from 'react'
import { formDataBodySerializer } from '@hey-api/client-fetch'
import {
  aiAgentsListQueryKey,
  aiConversationsListQueryKey,
  aiConversationsMessagesCreateMutation,
  aiConversationsMessagesListInfiniteQueryKey,
  aiConversationsMessagesListQueryKey,
  aiConversationsRetrieveQueryKey,
  useApiMutation,
} from '@blacksmith/api'
import { MessageViewContext } from '../../chat-view/message-view-context'
import { notificationCountsQueryKeyPrefix } from '../notifications'
import { track } from '../../measurement'

export interface SendMessagePayload {
  content: string
  attachments?: File[]
  targetAgentSlug?: string
}

/**
 * POSTs a user turn and returns the assistant reply, saying the page it
 * is sent from where `MessageViewContext` names one. Goes through the
 * generated `aiConversationsMessagesCreate` SDK. When `attachments`
 * are present the request is switched to `multipart/form-data` via
 * `@hey-api/client-fetch`'s `formDataBodySerializer`; otherwise the
 * default JSON path is used.
 *
 * Invalidates the conversation's message list + retrieve queries so
 * the new turn lands in the thread immediately.
 */
export function useSendMessage(conversationId: string | undefined) {
  const id = conversationId ?? ''
  const view = useContext(MessageViewContext)
  const mutation = useApiMutation({
    ...aiConversationsMessagesCreateMutation(),
    invalidateKeys: [
      aiConversationsMessagesListInfiniteQueryKey({
        path: { conversation_id: id },
      }),
      aiConversationsMessagesListQueryKey({
        path: { conversation_id: id },
      }),
      aiConversationsRetrieveQueryKey({ path: { id } }),
      // Backend bumps `last_read_at` after the agent reply lands —
      // refresh the unread surfaces so the dots clear at once.
      aiConversationsListQueryKey(),
      aiAgentsListQueryKey(),
      notificationCountsQueryKeyPrefix(),
    ],
  })

  const buildVariables = ({ content, attachments, targetAgentSlug }: SendMessagePayload) => {
    const hasAttachments = !!attachments && attachments.length > 0
    const body = {
      content,
      ...(targetAgentSlug ? { target_agent_slug: targetAgentSlug } : {}),
      ...(hasAttachments ? { attachments } : {}),
      // As JSON text, the way a multipart body has to carry it, so both bodies send it alike.
      ...(view ? { view: JSON.stringify(view) } : {}),
    }
    return {
      path: { conversation_id: id },
      body,
      // When attachments ride along, switch to FormData and let
      // `fetch` set the multipart boundary itself.
      ...(hasAttachments
        ? {
            bodySerializer: formDataBodySerializer.bodySerializer,
            headers: { 'Content-Type': null },
          }
        : {}),
    }
  }

  return {
    ...mutation,
    mutate: (payload: SendMessagePayload, callbacks?: Parameters<typeof mutation.mutate>[1]) =>
      mutation.mutate(buildVariables(payload), {
        ...callbacks,
        onSuccess: (...args) => {
          // Shapes only — the content stays in the conversation.
          track('message_sent', {
            conversation: id,
            target_agent: payload.targetAgentSlug ?? '',
            has_attachments: !!payload.attachments?.length,
          })
          callbacks?.onSuccess?.(...args)
        },
      }),
  }
}
