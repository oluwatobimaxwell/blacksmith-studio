import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTaskDetail } from '@/api/hooks/tasks'
import { START_TICKET_PARAM } from '@/features/studio-panel'
import { ticketRefOf, type TicketRef } from '@/features/studio/composer/utils/ticket-ref'
import { useStableCallback } from '@/shared/hooks'
import { useDropParam } from './use-drop-param'

/** A ticket opened from its page that no chat has worked yet: put in the composer to be started, once it has loaded,
 *  and taken off the address so a reload does not put it back. */
export function useTicketFromAddress(pick: (ticket: TicketRef) => void) {
  const [params] = useSearchParams()
  const taskId = params.get(START_TICKET_PARAM) ?? ''
  const { data: task } = useTaskDetail({ taskId })
  const place = useStableCallback(pick)
  const drop = useDropParam(START_TICKET_PARAM)

  useEffect(() => {
    if (!task || task.id !== taskId) return
    place(ticketRefOf(task))
    drop()
  }, [task, taskId, place, drop])
}
