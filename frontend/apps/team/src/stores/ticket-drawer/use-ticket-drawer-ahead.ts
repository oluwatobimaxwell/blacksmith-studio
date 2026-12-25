import { useTicketDrawerStore } from './ticket-drawer-store'

/** The ticket the drawer shows ahead of the address: '' while it closes, null when the address says. */
export const useTicketDrawerAhead = () => useTicketDrawerStore((state) => state.ahead)
