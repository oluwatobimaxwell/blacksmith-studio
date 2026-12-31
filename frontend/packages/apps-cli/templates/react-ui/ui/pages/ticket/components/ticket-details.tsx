import { Heading, ListRow, Skeleton, Text, VStack } from '@blacksmith/apps-ui'
import { useTicket } from '../../../api/use-ticket'
import { Path } from '../../../router/paths'

export function TicketDetails({ id }: { id: string }) {
  const ticket = useTicket(id)

  return (
    <VStack align="stretch" spacing="sm">
      <ListRow to={Path.Tickets}>
        <Text variant="muted">All open tickets</Text>
      </ListRow>
      <Skeleton isLoaded={!ticket.isPending}>
        <Heading size="md">{ticket.data?.title}</Heading>
        <Text variant="muted">{ticket.data?.code}</Text>
      </Skeleton>
    </VStack>
  )
}
