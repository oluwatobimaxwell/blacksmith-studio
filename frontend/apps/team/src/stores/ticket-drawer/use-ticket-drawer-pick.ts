import { useTicketDrawerStore } from './ticket-drawer-store'

/** The "Add to chat" the chat on screen offers the ticket drawer; none where no chat takes tickets. */
export const useTicketDrawerPick = () => useTicketDrawerStore((state) => state.pick)
