import { buildPath } from '@blacksmith/apps-react'
import { ListRow, Skeleton, Text, VStack } from '@blacksmith/apps-ui'
import { useOpenTickets } from '../../../api/use-open-tickets'
import { Path } from '../../../router/paths'

export function TicketList() {
  const tickets = useOpenTickets()

  return (
    <Skeleton isLoaded={!tickets.isPending}>
      <VStack align="stretch" spacing="xs">
        {tickets.data?.results.map((ticket) => (
          <ListRow key={ticket.id} to={buildPath(Path.Ticket, { id: ticket.id })}>
            <Text>{ticket.title}</Text>
          </ListRow>
        ))}
      </VStack>
    </Skeleton>
  )
}
