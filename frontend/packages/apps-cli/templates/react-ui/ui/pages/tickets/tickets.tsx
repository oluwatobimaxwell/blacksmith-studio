import { Heading, VStack } from '@blacksmith/apps-ui'
import { OpenTicketCount } from '../../components/open-ticket-count'
import { TicketList } from './components/ticket-list'

export function TicketsPage() {
  return (
    <VStack align="stretch" spacing="sm" p="lg">
      <Heading size="md">__APP_NAME__</Heading>
      <OpenTicketCount />
      <TicketList />
    </VStack>
  )
}
