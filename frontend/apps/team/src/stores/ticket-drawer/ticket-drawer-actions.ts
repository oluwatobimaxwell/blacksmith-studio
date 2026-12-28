import type { Task } from '@blacksmith/api'
import { useTicketDrawerStore } from './ticket-drawer-store'

type Pick = (ticket: Task) => void

/** A chat on screen offering the drawer its "Add to chat", and taking it back as it goes; and the drawer showing a
 *  ticket before the address has it. */
export const ticketDrawerActions = {
  offer: (pick: Pick) => useTicketDrawerStore.setState({ pick }),
  /** Only the chat's own: another that showed meanwhile keeps its offer. */
  withdraw: (pick: Pick) => {
    if (useTicketDrawerStore.getState().pick === pick) useTicketDrawerStore.setState({ pick: null })
  },
  /** Show this ticket now, '' for none, while the address moves to it. */
  showAhead: (taskId: string) => useTicketDrawerStore.setState({ ahead: taskId }),
  /** The address has caught up. */
  settle: () => useTicketDrawerStore.setState({ ahead: null }),
}
