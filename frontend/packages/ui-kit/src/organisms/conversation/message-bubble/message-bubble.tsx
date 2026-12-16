import { useState, type ElementType, type ReactNode } from 'react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import type { ConversationMessage, Participant, ToolUseRenderer } from '../types'
import { useLayerStyle } from '../../../hooks/use-theme-style'
import { bubbleCorners } from './utils/bubble-corners'
import { Avatar } from './avatar'
import { Bubble } from './bubble'
import { MessageActions } from './message-actions'
import { FloatingActions } from './floating-actions'
import { MessageEditor } from './message-editor'
import { MessageHoverActions } from './message-hover-actions'
import { Meta } from './meta'

export interface MessageBubbleProps {
  message: ConversationMessage
  participant: Participant
  /** Map of every participant in the conversation, used to resolve
   *  inline `@<slug>` mentions to a chip with avatar + name. */
  participants?: Record<string, Participant>
  /** Continues the sender's run from the message above: no avatar or
   *  name, and the corners tuck in to meet it. */
  isGrouped?: boolean
  /** The message below continues this one's run. */
  isContinued?: boolean
  isOwn?: boolean
  renderToolUse?: ToolUseRenderer
  onRetry?: () => void
  /** Save an in-place edit of this message. When provided (and the
   *  message is the current user's, live, non-deleted) an Edit action
   *  appears in the hover menu. */
  onEdit?: (text: string) => void
  /** Unsend this message. Gated the same way as `onEdit`. */
  onDelete?: () => void
  /** Ask the agent again about this message — set only for a message
   *  left waiting on a reply. Shows the hover action row. */
  onRetryTurn?: () => void
  /** Edit the text, then ask again. Shares the row with `onRetryTurn`. */
  onEditRetry?: (text: string) => void
  /** Router link component for any CTA inside the bubble. */
  linkAs?: ElementType
  /** Joined to the bottom of the bubble, at its width, as part of the
   *  message: something the message asks of the reader. */
  footer?: ReactNode
}

/**
 * Renders one message with avatar, meta, and content.
 *
 * Every message — own or other — is left-aligned in a notebook-style
 * thread with the avatar in a fixed left gutter. No card / bubble
 * chrome around the content; the distinction between speakers reads
 * from the avatar + meta row above the text, not from a coloured
 * tile.
 *
 * When `onEdit` / `onDelete` are supplied for the user's own live
 * messages, a hover kebab exposes Edit (inline) and Unsend.
 */
export function MessageBubble({
  message,
  participant,
  participants,
  isGrouped = false,
  isContinued = false,
  isOwn = false,
  renderToolUse,
  onRetry,
  onEdit,
  onDelete,
  onRetryTurn,
  onEditRetry,
  linkAs,
  footer,
}: MessageBubbleProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isHovered, setIsHovered] = useState(false)

  const hideAttribution = !!message.hideAttribution
  // Only the sender can manage a live message — never a tombstone, an
  // optimistic pending row, or a failed send (which has its own retry).
  const canManage = isOwn && !message.isDeleted && !message.isPending && !message.isFailed && (!!onEdit || !!onDelete)

  const bubbleStyle = useLayerStyle('messageBubble')
  const corners = bubbleCorners({ continues: isGrouped, continued: isContinued })
  const bubble = (
    <Bubble
      linkAs={linkAs}
      message={message}
      participants={participants}
      isOwn={isOwn}
      renderToolUse={renderToolUse}
      onRetry={onRetry}
      isJoined={!!footer}
      corners={corners}
    />
  )

  const firstText = message.contentBlocks.find((b) => b.type === 'text')?.text ?? ''

  // Copy is offered on anything with text to copy — the user's turns
  // and the agent's alike. Retry / Edit ride the same row but only
  // where the caller supplied them. Nothing shows on a tombstone, an
  // optimistic pending row, or a failed send (which has its own
  // inline retry).
  const showHoverActions =
    !message.isDeleted && !message.isPending && !message.isFailed && (!!firstText || !!onRetryTurn || !!onEditRetry)

  return (
    <HStack
      align="flex-start"
      gap="12px"
      role="article"
      aria-label={hideAttribution ? 'Responding' : `Message from ${participant.name}`}
      justify="flex-start"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {!hideAttribution && <Avatar participant={participant} hidden={isGrouped} />}

      <VStack align="flex-start" gap="5px" minW={0} flex={1} position="relative">
        {!isGrouped && !hideAttribution && (
          <Meta participant={participant} createdAt={message.createdAt} isEdited={!!message.isEdited} />
        )}
        {isEditing ? (
          <MessageEditor
            initialText={firstText}
            onSave={(text) => {
              // Only ever one of the two is wired: `onEdit` is a
              // human-DM edit, `onEditRetry` re-asks an agent.
              if (onEdit) onEdit(text)
              else onEditRetry?.(text)
              setIsEditing(false)
            }}
            onCancel={() => setIsEditing(false)}
          />
        ) : footer ? (
          <Box
            w="full"
            overflow="hidden"
            data-joined-bubble
            sx={{ borderRadius: bubbleStyle.borderRadius, boxShadow: bubbleStyle.boxShadow, ...corners }}
          >
            {bubble}
            {footer}
          </Box>
        ) : (
          bubble
        )}
        {!isEditing && (showHoverActions || canManage) && (
          <FloatingActions isVisible={isHovered}>
            {showHoverActions && (
              <MessageHoverActions
                text={firstText}
                onRetry={onRetryTurn}
                onEdit={onEditRetry ? () => setIsEditing(true) : undefined}
              />
            )}
            {canManage && <MessageActions onEdit={onEdit ? () => setIsEditing(true) : undefined} onDelete={onDelete} />}
          </FloatingActions>
        )}
      </VStack>
    </HStack>
  )
}
