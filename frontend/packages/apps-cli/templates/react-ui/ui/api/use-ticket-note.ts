import { useStudio } from '@blacksmith/apps-react'
import { useQuery } from '@tanstack/react-query'
import type { TicketNote } from '../../shared/ticket-note'
import { queryKeys } from './query-keys'

export function useTicketNote(ticketId: string) {
  const studio = useStudio()
  return useQuery({
    queryKey: queryKeys.ticketNote(ticketId),
    queryFn: () => studio.server.get<TicketNote>(`tickets/${ticketId}/note`),
  })
}
