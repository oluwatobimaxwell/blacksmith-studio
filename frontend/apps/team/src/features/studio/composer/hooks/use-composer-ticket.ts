import { chatOwnerId, type ChatTarget } from '@/api/hooks/chat'
import { useStudioField } from '@/stores'
import type { TicketRef } from '../utils/ticket-ref'
import { useComposerList } from './use-composer-list'
import { useTicketChoice } from './use-ticket-choice'
import { useOpenTicketsTab } from '../../tickets/hooks/use-open-tickets-tab'

/** The ticket the next message hands to a codebase chat to work, one at a time: picking another takes its place. None
 *  to pick in a ticket's own chat. Sent, it is worked here, or, when the chat already works another, the agent asks
 *  whether in a new chat instead. Handed here, it leaves the box at once and shows in the chat as it goes, like any
 *  message. */
export function useComposerTicket(target: ChatTarget, sendTicket: (ticket: TicketRef, note: string) => void) {
  const list = useComposerList<TicketRef>(target, 'ticket')
  const handHere = (ticket: TicketRef, note: string) => {
    list.clear()
    sendTicket(ticket, note)
  }
  const choice = useTicketChoice(target, handHere, list.clear)
  const [isHeld] = useStudioField(chatOwnerId(target), 'ticketHeld')
  return {
    ticket: list.items[0] ?? null,
    canPick: target.kind === 'session',
    /** A card dragged off a board in the Tickets tab is held over the box. */
    isHeld,
    /** The chat's Tickets tab, with every open ticket and the chat's own. */
    openTab: useOpenTicketsTab(target),
    pick: (ticket: TicketRef) => {
      list.clear()
      list.add([ticket])
    },
    remove: list.clear,
    /** The ticket handed on with what was written: here, or held while the agent asks where. */
    send: choice.send,
    /** The question open over the box while a ticket is held; its answers clear the ticket once it is handed on. */
    choice,
  }
}
