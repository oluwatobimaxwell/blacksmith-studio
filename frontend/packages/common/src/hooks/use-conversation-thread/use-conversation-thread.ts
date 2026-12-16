import { useMemo } from 'react'
import type { ConversationMessage } from '@blacksmith/ui-kit'
import { useLiveReplies } from '../../live'
import { useMessages } from '../../queries/ai'
import { MESSAGE_SENDER_IDS, hasUserVisibleContent, humanSendersFrom, toConversationMessages } from '../../utils'
import { useMessageActions, useOutgoingTurn } from './hooks'
import { liveReplyMessages } from './utils'
import { withMessageReferences } from '../../utils/message-references'
import { useTopicHref } from './conversation-links'
import { useTypedReferences } from './use-typed-references'
import type { UseConversationThreadResult } from './types'

export function useConversationThread(
  conversationId: string | null,
  agentSenderId: string,
  {
    userSenderId = MESSAGE_SENDER_IDS.user,
    mentionableSlugs = [],
    currentUserId,
  }: {
    userSenderId?: string
    mentionableSlugs?: string[]
    /** Numeric id of the signed-in user — lets a teammate's messages
     *  attribute to them instead of collapsing to "you". */
    currentUserId?: number
  } = {},
): UseConversationThreadResult {
  const messages = useMessages(conversationId ?? undefined)
  const replies = useLiveReplies(conversationId ?? '')

  const slugSet = useMemo(() => new Set(mentionableSlugs.map((s) => s.toLowerCase())), [mentionableSlugs])
  const isMultiAgent = mentionableSlugs.length > 1
  const hasAgentToAwait = mentionableSlugs.length > 0

  const topicHref = useTopicHref()

  const serverMessages = useMemo(
    () => toConversationMessages(messages.messages, agentSenderId, currentUserId, topicHref),
    [messages.messages, agentSenderId, currentUserId, topicHref],
  )

  const humanSenders = useMemo(
    () => humanSendersFrom(messages.messages, currentUserId),
    [messages.messages, currentUserId],
  )

  const { ownTurn, onSend, retryMessage, retryTurn, isSending } = useOutgoingTurn({
    conversationId,
    serverMessages,
    userSenderId,
    agentSenderId,
    slugSet,
    isMultiAgent,
    hasAgentToAwait,
  })

  const { editMessage, unsendMessage } = useMessageActions(conversationId)

  // Same call as a plain retry, with the rewritten text carried along.
  const editRetry = retryTurn ? (messageId: string, text: string) => retryTurn(messageId, text) : undefined

  const allMessages = useMemo(() => {
    const at = serverMessages.at(-1)?.createdAt ?? ownTurn?.sentAt ?? new Date().toISOString()
    const live = liveReplyMessages(replies, at)
    // A reply being written stands in for the "…" that waited for it.
    const waiting = live.length > 0 ? live : [ownTurn?.pendingAgent ?? null]
    const extras = [ownTurn?.userMsg ?? null, ...waiting].filter((m): m is ConversationMessage => m !== null)
    return extras.length > 0 ? [...serverMessages, ...extras] : serverMessages
  }, [serverMessages, ownTurn, replies])

  const referencedMessages = useMemo(
    () => allMessages.filter(hasUserVisibleContent).map(withMessageReferences),
    [allMessages],
  )
  const displayMessages = useTypedReferences(referencedMessages)

  return {
    displayMessages,
    allMessages,
    isLoadingMessages: messages.isLoading,
    isFetchingOlder: messages.isFetchingOlder,
    hasOlder: messages.hasOlder,
    onLoadOlder: messages.fetchOlder,
    errorMessage: messages.error?.message ?? null,
    onSend,
    retryMessage,
    editMessage,
    unsendMessage,
    retryTurn,
    editRetry,
    isSending,
    humanSenders,
  }
}
