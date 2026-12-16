import { useCallback, useEffect, useState } from 'react'
import type { ComposerSendPayload, ConversationMessage } from '@blacksmith/ui-kit'
import { useRetryMessage } from '../../../queries/ai'
import { useSendMessage } from '../../../queries/ai'
import { describeSendFailure } from '@blacksmith/common'
import {
  agentSenderId as buildAgentSenderId,
  buildOptimisticAttachments,
  revokeOptimisticPreviews,
} from '../../../utils'
import { useQuotaFailureHrefs } from '../conversation-links'
import type { OptimisticTurn, RetryPayload } from '../types'
import { extractMention } from '../utils'

interface UseOutgoingTurnArgs {
  conversationId: string | null
  serverMessages: ConversationMessage[]
  userSenderId: string
  agentSenderId: string
  slugSet: Set<string>
  isMultiAgent: boolean
  hasAgentToAwait: boolean
}

export interface UseOutgoingTurnResult {
  ownTurn: OptimisticTurn | null
  onSend: (payload: ComposerSendPayload) => Promise<void>
  retryMessage: (messageId: string) => void
  /** Re-run the agent on a message the server already has, optionally
   *  rewriting its text first. Undefined where no agent owes a reply. */
  retryTurn?: (messageId: string, content?: string) => void
  isSending: boolean
}

export function useOutgoingTurn({
  conversationId,
  serverMessages,
  userSenderId,
  agentSenderId,
  slugSet,
  isMultiAgent,
  hasAgentToAwait,
}: UseOutgoingTurnArgs): UseOutgoingTurnResult {
  const sendMutation = useSendMessage(conversationId ?? undefined)
  const retryMutation = useRetryMessage(conversationId ?? undefined)
  const failureHrefs = useQuotaFailureHrefs()
  const [optimistic, setOptimistic] = useState<OptimisticTurn | null>(null)
  const [pendingFor, setPendingFor] = useState<string | null>(null)

  // The "…" bubble standing in for the reply until it lands. Shared by
  // send and retry so both wait the same way.
  const buildPendingAgent = useCallback(
    (sentAt: string, mentionedSlug?: string): ConversationMessage | null =>
      hasAgentToAwait
        ? {
            id: `optim-agent-${Date.now()}`,
            senderId: mentionedSlug ? buildAgentSenderId(mentionedSlug) : agentSenderId,
            createdAt: sentAt,
            contentBlocks: [],
            isPending: true,
            hideAttribution: isMultiAgent && !mentionedSlug,
          }
        : null,
    [hasAgentToAwait, agentSenderId, isMultiAgent],
  )

  const ownTurn = optimistic?.conversationId === conversationId ? optimistic : null

  useEffect(() => {
    if (!ownTurn?.userMsg) return
    const sentAtMs = new Date(ownTurn.sentAt).getTime()
    const userEchoed = serverMessages.some(
      (m) => m.senderId === userSenderId && new Date(m.createdAt).getTime() >= sentAtMs,
    )
    if (!userEchoed) return
    // The agent turn can span several messages, so the pending bubble
    // outlives the echo and is retired when the run itself settles.
    setOptimistic((prev) => (prev?.pendingAgent ? { ...prev, userMsg: null } : null))
  }, [serverMessages, ownTurn, userSenderId])

  const runSend = useCallback(
    (retryPayload: RetryPayload, opts: { existingUserMsgId?: string } = {}): Promise<void> => {
      const { existingUserMsgId } = opts
      if (!conversationId) return Promise.resolve()
      const { text, attachments, mentionedSlug } = retryPayload
      const sentAt = new Date().toISOString()
      const optimisticAttachments = buildOptimisticAttachments(attachments)
      const userMsg: ConversationMessage = {
        id: existingUserMsgId ?? `optim-user-${Date.now()}`,
        senderId: userSenderId,
        createdAt: sentAt,
        contentBlocks: text ? [{ type: 'text', text }] : [],
        isPending: true,
        ...(optimisticAttachments.length > 0 ? { attachments: optimisticAttachments } : {}),
      }
      const pendingAgent = buildPendingAgent(sentAt, mentionedSlug)
      setOptimistic({
        conversationId,
        userMsg,
        pendingAgent,
        sentAt,
        retryPayload,
      })
      setPendingFor(conversationId)

      return new Promise<void>((resolve) => {
        sendMutation.mutate(
          {
            content: text,
            attachments,
            targetAgentSlug: mentionedSlug,
          },
          {
            onError: (err) => {
              const failure = describeSendFailure(err, failureHrefs)
              setOptimistic({
                conversationId,
                userMsg: {
                  ...userMsg,
                  isPending: false,
                  isFailed: true,
                  failureReason: failure.reason,
                  ...(failure.action ? { failureAction: failure.action } : {}),
                },
                pendingAgent: null,
                sentAt,
                retryPayload,
              })
            },
            onSuccess: () => {
              setOptimistic((prev) => (prev?.conversationId === conversationId ? null : prev))
            },
            onSettled: () => {
              revokeOptimisticPreviews(optimisticAttachments)
              setPendingFor((prev) => (prev === conversationId ? null : prev))
              resolve()
            },
          },
        )
      })
    },
    [conversationId, sendMutation, userSenderId, buildPendingAgent, failureHrefs],
  )

  const onSend = useCallback(
    ({ text, attachments }: ComposerSendPayload): Promise<void> => {
      const trimmed = text.trim()
      const hasAttachments = attachments.length > 0
      if (!trimmed && !hasAttachments) return Promise.resolve()
      const mentionedSlug = extractMention(trimmed, slugSet)
      return runSend({ text: trimmed, attachments, mentionedSlug })
    },
    [runSend, slugSet],
  )

  const retryMessage = useCallback(
    (messageId: string) => {
      if (!ownTurn?.userMsg) return
      if (ownTurn.userMsg.id !== messageId) return
      if (!ownTurn.userMsg.isFailed) return
      void runSend(ownTurn.retryPayload, { existingUserMsgId: ownTurn.userMsg.id })
    },
    [ownTurn, runSend],
  )

  const retryTurn = useCallback(
    (messageId: string, content?: string) => {
      if (!conversationId) return
      const sentAt = new Date().toISOString()
      setOptimistic({
        conversationId,
        // The message is already on the server — only the reply is
        // outstanding, so there is no optimistic user bubble to add,
        // just the same waiting bubble a send puts up.
        userMsg: null,
        pendingAgent: buildPendingAgent(sentAt),
        sentAt,
        retryPayload: { text: content ?? '', attachments: [] },
      })
      setPendingFor(conversationId)
      retryMutation.mutate(
        { messageId, content },
        {
          onSettled: () => {
            setOptimistic((prev) => (prev?.conversationId === conversationId ? null : prev))
            setPendingFor((prev) => (prev === conversationId ? null : prev))
          },
        },
      )
    },
    [conversationId, retryMutation, buildPendingAgent],
  )

  return {
    ownTurn,
    onSend,
    retryMessage,
    // A human↔human DM has no turn to re-run.
    retryTurn: hasAgentToAwait ? retryTurn : undefined,
    isSending: (sendMutation.isPending || retryMutation.isPending) && pendingFor === conversationId,
  }
}
