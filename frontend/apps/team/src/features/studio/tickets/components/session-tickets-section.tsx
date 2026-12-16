import pluralize from 'pluralize'
import { DetailRows } from '../../screen/components/details/detail-rows'
import { DetailSection } from '../../screen/components/details/detail-section'
import { useSessionTicketRows } from '../hooks/use-session-ticket-rows'
import { SessionTicketRow } from './session-ticket-row'

interface Props {
  sessionId: string
}

/** The tickets this chat has worked, in the order they were handed to it: each by its code and title, where it stands
 *  on the board, opened whole with a click and dragged onto the composer. Nothing before the first. */
export function SessionTicketsSection({ sessionId }: Props) {
  const tickets = useSessionTicketRows(sessionId)
  if (!tickets.length) return null
  return (
    <DetailSection id="tickets" label="Tickets" summary={pluralize('ticket', tickets.length, true)}>
      <DetailRows>
        {tickets.map((ticket) => (
          <SessionTicketRow key={ticket.id} ticket={ticket} onOpen={ticket.onOpen} />
        ))}
      </DetailRows>
    </DetailSection>
  )
}
