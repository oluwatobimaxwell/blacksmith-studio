/** The app's note on a ticket: GET and PUT /tickets/:id/note's answer. */
export interface TicketNote {
  ticketId: string
  text: string
  /** When it was last saved; null for a ticket with no note. */
  updatedAt: string | null
}

/** A ticket's note before anyone writes one. */
export function emptyNote(ticketId: string): TicketNote {
  return { ticketId, text: '', updatedAt: null }
}
