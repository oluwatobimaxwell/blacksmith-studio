import { useMemo } from 'react'
import type { StudioPanelTaskTarget } from '@/features/studio-panel'
import { useStudioField } from '@/stores'
import { ticketRefOf, type TicketRef } from '../../composer/utils/ticket-ref'

/** The chat's composer as where a card dragged off a board in the Tickets tab is dropped: held over it, the composer
 *  shows it would take it, as it does a ticket dragged from a list; let go there, the ticket waits in it. None where the
 *  chat takes no tickets. */
export function useChatTaskTarget(
  chatId: string,
  onPick: ((ticket: TicketRef) => void) | null,
): StudioPanelTaskTarget | null {
  const [, setHeld] = useStudioField(chatId, 'ticketHeld')
  return useMemo(
    () =>
      onPick && {
        hover: setHeld,
        take: (task) => {
          setHeld(false)
          onPick(ticketRefOf(task))
        },
      },
    [setHeld, onPick],
  )
}
