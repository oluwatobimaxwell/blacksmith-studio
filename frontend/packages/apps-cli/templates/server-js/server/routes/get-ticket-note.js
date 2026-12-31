import { TicketNotes } from '../services/ticket-notes.js'

/** GET /tickets/:id/note: the app's note on a ticket, empty when there is none yet. */
export const getTicketNote = {
  method: 'GET',
  path: '/tickets/:id/note',
  run: ({ request, params }) => TicketNotes.of(request).read(params.id),
}
