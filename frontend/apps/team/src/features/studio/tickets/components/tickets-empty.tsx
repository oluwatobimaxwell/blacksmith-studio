import { Text } from '@blacksmith/ui-kit'
import type { TicketSearch } from '../hooks/use-ticket-search'
import { ticketsEmptyCopy } from '../utils/tickets-empty-copy'

/** Why a search over open tickets found none, in a line, for the composer's picker. */
export function TicketsEmpty({ search }: { search: TicketSearch }) {
  return (
    <Text fontSize="12.5px" color="ink.muted" textAlign="center" py="lg">
      {ticketsEmptyCopy(search).description}
    </Text>
  )
}
