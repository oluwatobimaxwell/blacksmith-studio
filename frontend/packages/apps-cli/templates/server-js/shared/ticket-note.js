/** A ticket's note before anyone writes one: `{ ticketId, text, updatedAt }`, as GET and PUT /tickets/:id/note
 *  answer. */
export function emptyNote(ticketId) {
  return { ticketId, text: '', updatedAt: null }
}
