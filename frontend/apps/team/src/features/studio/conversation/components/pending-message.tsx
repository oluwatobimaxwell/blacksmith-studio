import { memo } from 'react'
import { AlertCircle } from 'lucide-react'
import { Button, Flex, Text } from '@blacksmith/ui-kit'
import type { OutgoingMessage } from '../utils/outgoing-message'
import { OwnerBubble } from './owner-bubble'

interface Props {
  pending: OutgoingMessage
  onRetry: (key: string) => void
  /** Lets a message that did not go go; left out where the chat cannot drop one. */
  onDiscard?: (key: string) => void
}

/** A message on its way, shown the moment it was sent; or one that did not go, with what to do about it. */
export const PendingMessage = memo(function PendingMessage({ pending, onRetry, onDiscard }: Props) {
  if (pending.status === 'sending') {
    return (
      <OwnerBubble
        label="Sending…"
        body={pending.body}
        attachments={pending.attachments}
        isSending
        footnote={
          <Text fontSize="11px" color="ink.faint">
            {pending.isUploading ? 'Uploading…' : 'Sending…'}
          </Text>
        }
      />
    )
  }
  return (
    <OwnerBubble
      label="Not sent"
      body={pending.body}
      attachments={pending.attachments}
      footnote={
        <Flex align="center" gap="sm" wrap="wrap" justify="flex-end" role="alert">
          <Flex align="center" gap="xs" color="danger">
            <AlertCircle size={12} aria-hidden />
            <Text fontSize="11.5px" color="danger">
              Not sent. {pending.error}
            </Text>
          </Flex>
          <Button size="xs" variant="subtle" onClick={() => onRetry(pending.key)}>
            Retry
          </Button>
          {onDiscard && (
            <Button size="xs" variant="subtle" onClick={() => onDiscard(pending.key)}>
              Remove
            </Button>
          )}
        </Flex>
      }
    />
  )
})
