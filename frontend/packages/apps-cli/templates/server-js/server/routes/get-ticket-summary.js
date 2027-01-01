import { TicketSummaries } from '../services/ticket-summaries.js'

/** GET /ticket-summary: how many of the project's tickets are open. */
export const getTicketSummary = {
  method: 'GET',
  path: '/ticket-summary',
  run: ({ request }) => new TicketSummaries(request).summary(),
}
