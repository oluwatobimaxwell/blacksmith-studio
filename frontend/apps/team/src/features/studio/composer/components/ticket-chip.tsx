import { ListTodo } from 'lucide-react'
import { Text } from '@blacksmith/ui-kit'
import type { TicketRef } from '../utils/ticket-ref'
import { ComposerChip } from './composer-chip'

interface Props {
  ticket: TicketRef
  onRemove: () => void
}

/** The ticket the next message hands to the chat to work, waiting above the box. */
export function TicketChip({ ticket, onRemove }: Props) {
  return (
    <ComposerChip
      tooltip={`${ticket.code}: ${ticket.title}`}
      onRemove={onRemove}
      removeLabel={`Remove ticket ${ticket.code}`}
    >
      <ListTodo size={12} aria-hidden />
      <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" flexShrink={0}>
        {ticket.code}
      </Text>
      <Text as="span" className="chip-name" fontSize="12px" color="ink" noOfLines={1} minW={0}>
        {ticket.title}
      </Text>
    </ComposerChip>
  )
}
