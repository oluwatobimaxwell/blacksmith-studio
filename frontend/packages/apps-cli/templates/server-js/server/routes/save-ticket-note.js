import { noteInput } from '../checks/note-input.js'
import { TicketNotes } from '../services/ticket-notes.js'

/** PUT /tickets/:id/note: keeps the note written on a ticket. The route only reads the request; the check says what
 *  a valid body is, and the service holds the rules. */
export const saveTicketNote = {
  method: 'PUT',
  path: '/tickets/:id/note',
  run: ({ request, params, body }) => TicketNotes.of(request).save(params.id, noteInput(body)),
}
