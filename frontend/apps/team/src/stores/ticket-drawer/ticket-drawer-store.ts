import { create } from 'zustand'
import type { Task } from '@blacksmith/api'

interface TicketDrawerState {
  /** Puts a ticket in the chat on screen, offered by that chat while it shows; none where no chat takes tickets. */
  pick: ((ticket: Task) => void) | null
  /** The ticket the drawer shows ahead of the address while the page under it catches up, so opening, stepping and
   *  closing answer at once: '' while it closes, null once the address says the same. */
  ahead: string | null
}

/** What the ticket drawer offers beside the ticket, from the screen under it, and the ticket it shows ahead of the
 *  address. Not kept: it is whatever shows now. Read through `useTicketDrawerPick` and `useTicketDrawerAhead`, changed
 *  through `ticketDrawerActions`; not exported past the folder. */
export const useTicketDrawerStore = create<TicketDrawerState>(() => ({ pick: null, ahead: null }))
