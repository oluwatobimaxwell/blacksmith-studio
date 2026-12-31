import { Skeleton, Text } from '@blacksmith/apps-ui'
import { useTicketSummary } from '../api/use-ticket-summary'

export function OpenTicketCount() {
  const summary = useTicketSummary()

  return (
    <Skeleton isLoaded={!summary.isPending}>
      <Text variant="muted">This project has {summary.data?.open ?? 0} open tickets.</Text>
    </Skeleton>
  )
}
