import { useStudio } from '@blacksmith/apps-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { TicketNote } from '../../shared/ticket-note'
import { queryKeys } from './query-keys'

export function useSaveTicketNote(ticketId: string) {
  const studio = useStudio()
  const client = useQueryClient()
  return useMutation({
    mutationFn: (text: string) => studio.server.put<TicketNote>(`tickets/${ticketId}/note`, { text }),
    onSuccess: (note) => client.setQueryData(queryKeys.ticketNote(ticketId), note),
  })
}
