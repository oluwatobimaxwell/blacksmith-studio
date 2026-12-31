import type { StudioRequest } from '@blacksmith/apps-sdk/server'
import type { TicketSummary } from '../../shared/ticket-summary'

/** The project's tickets, summed up for the tab. */
export class TicketSummaries {
  constructor(private readonly request: StudioRequest) {}

  async summary(): Promise<TicketSummary> {
    const tickets = await this.request.studio.getTickets({ is_open: true })
    return { open: tickets.count }
  }
}
