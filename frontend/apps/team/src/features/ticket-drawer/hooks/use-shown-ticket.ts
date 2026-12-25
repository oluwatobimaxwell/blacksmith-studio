import { useEffect } from 'react'
import { useTicketDrawer } from '@/shared/ticket-link'
import { ticketDrawerActions, useTicketDrawerAhead } from '@/stores'

/** The ticket the drawer shows: the one just opened or stepped to, before the address has it, then the address's. */
export function useShownTicket(): string {
  const { taskId } = useTicketDrawer()
  const ahead = useTicketDrawerAhead()
  useEffect(() => ticketDrawerActions.settle(), [taskId])
  return ahead ?? taskId
}
