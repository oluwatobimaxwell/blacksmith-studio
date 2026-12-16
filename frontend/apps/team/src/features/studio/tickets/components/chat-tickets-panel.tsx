import { ListChecks } from 'lucide-react'
import type { SessionTicket } from '@blacksmith/api'
import { Button, EmptyState } from '@blacksmith/ui-kit'
import { DetailRows } from '../../screen/components/details/detail-rows'
import { SessionTicketRow } from './session-ticket-row'

interface Props {
  tickets: readonly SessionTicket[]
  onOpen: (taskId: string) => void
  /** The project's work, to find a ticket to work here. */
  onBrowse: () => void
}

/** The tickets this chat works, in the order they were handed to it, each opened whole with a click and dragged onto
 *  the composer; or that it works none yet, with the way to the project's work. */
export function ChatTicketsPanel({ tickets, onOpen, onBrowse }: Props) {
  if (!tickets.length) {
    return (
      <EmptyState
        flex={1}
        justify="center"
        icon={<ListChecks size={20} aria-hidden />}
        title="No tickets in this chat yet"
        description="Add one from a sprint or the backlog, or drop one on the message box, and the agent works on it here."
        action={
          <Button size="sm" variant="secondary" onClick={onBrowse}>
            Browse the sprints
          </Button>
        }
      />
    )
  }
  return (
    <DetailRows>
      {tickets.map((ticket) => (
        <SessionTicketRow key={ticket.id} ticket={ticket} onOpen={() => onOpen(ticket.task_id)} />
      ))}
    </DetailRows>
  )
}
