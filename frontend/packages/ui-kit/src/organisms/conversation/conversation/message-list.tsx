import { Box, VStack } from '@chakra-ui/react'
import { type ElementType, type RefObject } from 'react'
import { MessageBubble } from '../message-bubble'
import type { ConversationMessage, Participant, MessageFooterRenderer, ToolUseRenderer } from '../types'
import { DaySeparator } from './day-separator'
import { LoadOlderButton } from './load-older-button'
import { useMessageGrouping } from './hooks/use-message-grouping'
import { fallbackParticipant } from './utils/fallback-participant'
import type { RailProps } from './types'

interface MessageListProps {
  messages: ConversationMessage[]
  participants: Record<string, Participant>
  currentUserId: string
  renderToolUse?: ToolUseRenderer
  renderMessageFooter?: MessageFooterRenderer
  onMessageRetry?: (messageId: string) => void
  onMessageEdit?: (messageId: string, text: string) => void
  onMessageDelete?: (messageId: string) => void
  messageEditWindowMs?: number
  /** Ask the agent again about a message left waiting on a reply. */
  onRetryTurn?: (messageId: string) => void
  /** Rewrite that message's text, then ask again. */
  onEditRetry?: (messageId: string, text: string) => void
  /** Suppresses the retry row while a turn is in flight. */
  isSending?: boolean

  /** Set when older history is reachable. Renders the pill above the
   *  first bubble. */
  hasOlder: boolean
  isFetchingOlder: boolean
  onLoadOlder?: () => void
  /** Triggered by the pill. */
  onLoadOlderClick: () => void

  /** Marker the parent's auto-scroll hook focuses on. */
  bottomRef: RefObject<HTMLDivElement | null>

  railProps: RailProps

  /** Router link component, threaded to any CTA a bubble renders. */
  linkAs?: ElementType
}

/**
 * The messages list section. A sender's run of messages stacks tightly
 * under one avatar and name, runs sit apart, and each day opens with a
 * separator (`useMessageGrouping`). Includes the optional "Load older"
 * pill and the auto-scroll marker.
 */
export function MessageList({
  messages,
  participants,
  currentUserId,
  renderToolUse,
  renderMessageFooter,
  onMessageRetry,
  onMessageEdit,
  onMessageDelete,
  messageEditWindowMs,
  onRetryTurn,
  onEditRetry,
  isSending = false,
  hasOlder,
  isFetchingOlder,
  onLoadOlder,
  onLoadOlderClick,
  bottomRef,
  railProps,
  linkAs,
}: MessageListProps) {
  const placed = useMessageGrouping(messages)
  // One reference instant so every bubble's window check agrees within
  // a single render pass.
  const nowMs = Date.now()
  const withinEditWindow = (createdAt: string) =>
    messageEditWindowMs == null || nowMs - new Date(createdAt).getTime() < messageEditWindowMs

  return (
    <VStack as="section" aria-label="Conversation" align="stretch" gap={0} pb="md" pt="md" {...railProps}>
      {hasOlder && onLoadOlder && (
        <Box pb="md">
          <LoadOlderButton isFetching={isFetchingOlder} onClick={onLoadOlderClick} />
        </Box>
      )}
      {placed.map(({ message, placement }, i) => {
        const participant = participants[message.senderId] ?? fallbackParticipant(message.senderId)
        const isOwn = message.senderId === currentUserId
        const canManage = isOwn && withinEditWindow(message.createdAt)
        // Copy rides on every message and is decided by the bubble.
        // Retry is only offered where it can act without disturbing
        // anything: the user's own turn, last in the thread, with
        // nothing on its way — i.e. the agent never answered it.
        const isWaiting =
          isOwn &&
          i === messages.length - 1 &&
          !isSending &&
          !message.isPending &&
          !message.isFailed &&
          !message.isDeleted
        return (
          <Box key={message.id} pt={i === 0 ? 0 : placement.continues ? '3px' : 'xl'}>
            {placement.startsDay && (
              <Box pb="md" pt={i === 0 ? 0 : 'sm'}>
                <DaySeparator at={message.createdAt} />
              </Box>
            )}
            <MessageBubble
              linkAs={linkAs}
              message={message}
              participant={participant}
              participants={participants}
              isGrouped={placement.continues}
              isContinued={placement.continued}
              isOwn={isOwn}
              renderToolUse={renderToolUse}
              footer={renderMessageFooter?.(message)}
              onRetry={message.isFailed && onMessageRetry ? () => onMessageRetry(message.id) : undefined}
              onEdit={canManage && onMessageEdit ? (text) => onMessageEdit(message.id, text) : undefined}
              onDelete={canManage && onMessageDelete ? () => onMessageDelete(message.id) : undefined}
              onRetryTurn={isWaiting && onRetryTurn ? () => onRetryTurn(message.id) : undefined}
              onEditRetry={isWaiting && onEditRetry ? (text) => onEditRetry(message.id, text) : undefined}
            />
          </Box>
        )
      })}
      <div ref={bottomRef} aria-hidden />
    </VStack>
  )
}
