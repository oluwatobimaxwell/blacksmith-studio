import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTaskDetail } from '@/api/hooks/tasks'
import { START_TICKET_PARAM } from '@/features/studio-panel'
import { ticketRefOf, type TicketRef } from '@/features/studio/composer/utils/ticket-ref'
import { useStableCallback } from '@/shared/hooks'
import { ticketSearch } from '@/shared/ticket-link'

/** A ticket opened from its page that no chat has worked yet: put in the composer to be started, and open in its drawer
 *  over the chat to be read first, once it has loaded; the start taken off the address so a reload does not put it
 *  back. */
export function useTicketFromAddress(pick: (ticket: TicketRef) => void) {
  const [params, setParams] = useSearchParams()
  const taskId = params.get(START_TICKET_PARAM) ?? ''
  const { data: task } = useTaskDetail({ taskId })
  const place = useStableCallback((ticket: TicketRef) => {
    pick(ticket)
    setParams(
      (was) => {
        const next = ticketSearch(was, ticket.id)
        next.delete(START_TICKET_PARAM)
        return next
      },
      { replace: true },
    )
  })

  useEffect(() => {
    if (!task || task.id !== taskId) return
    place(ticketRefOf(task))
  }, [task, taskId, place])
}
