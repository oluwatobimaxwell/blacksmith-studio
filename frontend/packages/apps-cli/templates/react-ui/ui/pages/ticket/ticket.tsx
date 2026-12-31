import { useParams } from 'react-router-dom'
import { VStack } from '@blacksmith/apps-ui'
import { TicketDetails } from './components/ticket-details'
import { TicketNote } from './components/ticket-note'

export function TicketPage() {
  const { id = '' } = useParams()

  return (
    <VStack align="stretch" spacing="lg" p="lg">
      <TicketDetails id={id} />
      <TicketNote ticketId={id} />
    </VStack>
  )
}
