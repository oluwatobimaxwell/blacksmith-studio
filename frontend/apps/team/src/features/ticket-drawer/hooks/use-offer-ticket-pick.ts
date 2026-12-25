import { useEffect } from 'react'
import type { Task } from '@blacksmith/api'
import { ticketDrawerActions } from '@/stores'
import { useStableCallback } from '@/shared/hooks'
import { ticketRefOf, type TicketRef } from '@/features/studio/composer/utils/ticket-ref'

/** A chat on screen offering the ticket drawer its "Add to chat" while it shows; none offered where it takes none. */
export function useOfferTicketPick(pick: ((ticket: TicketRef) => void) | null) {
  const offered = useStableCallback((task: Task) => pick?.(ticketRefOf(task)))
  const isOffered = pick !== null
  useEffect(() => {
    if (!isOffered) return
    ticketDrawerActions.offer(offered)
    return () => ticketDrawerActions.withdraw(offered)
  }, [isOffered, offered])
}
