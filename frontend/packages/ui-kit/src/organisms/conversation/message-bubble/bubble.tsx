import { Box, HStack } from '@chakra-ui/react'
import type { ElementType } from 'react'
import { AlertCircle } from 'lucide-react'
import { Text } from '../../../atoms/text'
import { useLayerStyle } from '../../../hooks/use-theme-style'
import { TypingIndicator } from '../typing-indicator'
import type { ConversationMessage, MessageFailureAction, Participant, ToolUseRenderer } from '../types'
import { AttachmentStrip } from './attachment-strip'
import { QuoteBlock } from './quote-block'
import { ReferenceStrip } from './reference-strip'
import { LearningSuggestionCard } from './learning-suggestion-card'
import { BlockList } from './block-list'

export function Bubble({
  message,
  participants,
  isOwn,
  renderToolUse,
  linkAs,
  onRetry,
  isJoined = false,
  corners = {},
}: {
  message: ConversationMessage
  participants?: Record<string, Participant>
  isOwn: boolean
  renderToolUse?: ToolUseRenderer
  /** Router link component. Omitted, failure CTAs fall back to a
   *  plain anchor — correct, just a full page load. */
  linkAs?: ElementType
  onRetry?: () => void
  /** Something hangs off the bottom of this bubble as one shape: the
   *  frame around both carries the corners and the shadow instead. */
  isJoined?: boolean
  /** Corner overrides where the bubble meets others in its run. */
  corners?: Record<string, string>
}) {
  const isFailed = !!message.isFailed
  const isPending = !!message.isPending
  const bubbleStyle = useLayerStyle('messageBubble')

  if (message.isDeleted) {
    return (
      <Text as="span" fontSize="14px" fontStyle="italic" color="ink.faint" aria-label="Unsent message">
        {isOwn ? 'You unsent a message' : 'This message was unsent'}
      </Text>
    )
  }

  return (
    <Box
      w="full"
      fontSize="15px"
      lineHeight="1.65"
      color={isFailed ? 'danger' : 'ink'}
      opacity={isPending ? 0.6 : 1}
      transition="opacity 0.15s ease"
      data-own={isOwn || undefined}
      sx={isJoined ? { ...bubbleStyle, borderRadius: 0, boxShadow: 'none' } : { ...bubbleStyle, ...corners }}
    >
      {message.attachments && message.attachments.length > 0 && (
        <AttachmentStrip
          attachments={message.attachments}
          isOwn={isOwn}
          hasFollowingText={message.contentBlocks.length > 0}
        />
      )}

      {message.references && message.references.length > 0 && (
        <ReferenceStrip
          references={message.references}
          isOwn={isOwn}
          hasFollowingText={message.contentBlocks.length > 0}
          linkAs={linkAs}
        />
      )}

      {message.quote && <QuoteBlock quote={message.quote} />}

      {message.contentBlocks.length === 0 && isPending && !message.references?.length ? (
        <TypingIndicator />
      ) : (
        <BlockList
          blocks={message.contentBlocks}
          participants={participants}
          renderToolUse={renderToolUse}
          message={message}
        />
      )}

      {/* Under the text, not above it: a suggestion follows from what
          was said. Attachments sit above for the opposite reason —
          they are what the turn is about. */}
      {message.learningSuggestions?.map((suggestion) => (
        <LearningSuggestionCard key={suggestion.id} suggestion={suggestion} linkAs={linkAs} />
      ))}

      {isFailed && onRetry && (
        <FailedFooter reason={message.failureReason} action={message.failureAction} linkAs={linkAs} onRetry={onRetry} />
      )}
    </Box>
  )
}

function FailedFooter({
  reason,
  action,
  linkAs,
  onRetry,
}: {
  reason?: string
  action?: MessageFailureAction
  linkAs?: ElementType
  onRetry: () => void
}) {
  return (
    <HStack mt="6px" gap="8px" flexWrap="wrap">
      <HStack as="span" gap="6px" color="danger" fontSize="12px" fontWeight={500}>
        <AlertCircle size={13} aria-hidden />
        <span>{reason || "Couldn't send. Network hiccup."}</span>
      </HStack>
      {/* The way out comes first: retrying a send that was refused for
          a reason won't help until the reason is dealt with. */}
      {action && (
        <Box
          // Router-agnostic, like the rest of the kit: the app hands
          // in its Link and the destination prop follows suit.
          as={linkAs ?? 'a'}
          {...(linkAs ? { to: action.href } : { href: action.href })}
          fontSize="12px"
          fontWeight={600}
          color="danger"
          textDecoration="underline"
          textUnderlineOffset="2px"
          px="4px"
          py="2px"
        >
          {action.label}
        </Box>
      )}
      <Box
        as="button"
        type="button"
        onClick={onRetry}
        fontSize="12px"
        fontWeight={600}
        color="danger"
        background="transparent"
        border="none"
        textDecoration="underline"
        textUnderlineOffset="2px"
        cursor="pointer"
        px="4px"
        py="2px"
      >
        Retry
      </Box>
    </HStack>
  )
}
