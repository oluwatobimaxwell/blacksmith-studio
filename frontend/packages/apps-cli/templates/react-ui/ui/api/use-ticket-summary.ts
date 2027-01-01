import { useStudio } from '@blacksmith/apps-react'
import { useQuery } from '@tanstack/react-query'
import type { TicketSummary } from '../../shared/ticket-summary'
import { queryKeys } from './query-keys'

export function useTicketSummary() {
  const studio = useStudio()
  return useQuery({
    queryKey: queryKeys.ticketSummary,
    queryFn: () => studio.server.get<TicketSummary>('ticket-summary'),
  })
}
