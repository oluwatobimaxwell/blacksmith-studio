import type { AppRoute } from '@blacksmith/apps-sdk/server'
import { TicketNotes } from '../services/ticket-notes'

/** GET /tickets/:id/note: the app's note on a ticket, empty when there is none yet. */
export const getTicketNote: AppRoute = {
  method: 'GET',
  path: '/tickets/:id/note',
  run: ({ request, params }) => TicketNotes.of(request).read(params.id!),
}
