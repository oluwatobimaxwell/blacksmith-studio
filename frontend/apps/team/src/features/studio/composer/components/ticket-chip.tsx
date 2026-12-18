import { ListTodo } from 'lucide-react'
import { AttachmentCard, IconTile } from '@blacksmith/ui-kit'
import type { TicketRef } from '../utils/ticket-ref'

interface Props {
  ticket: TicketRef
  onRemove: () => void
}

/** The ticket the next message hands to the chat to work, waiting above the box. */
export function TicketChip({ ticket, onRemove }: Props) {
  return (
    <AttachmentCard
      mark={<IconTile icon={ListTodo} color="brand" />}
      title={ticket.title}
      meta={`Ticket ${ticket.code}`}
      tooltip={`${ticket.code}: ${ticket.title}`}
      onRemove={onRemove}
      removeLabel={`Remove ticket ${ticket.code}`}
    />
  )
}
