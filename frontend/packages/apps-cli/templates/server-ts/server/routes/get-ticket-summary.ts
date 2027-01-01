import type { AppRoute } from '@blacksmith/apps-sdk/server'
import { TicketSummaries } from '../services/ticket-summaries'

/** GET /ticket-summary: how many of the project's tickets are open. */
export const getTicketSummary: AppRoute = {
  method: 'GET',
  path: '/ticket-summary',
  run: ({ request }) => new TicketSummaries(request).summary(),
}
