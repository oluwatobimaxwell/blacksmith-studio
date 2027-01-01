/** The project's tickets, summed up for the tab. */
export class TicketSummaries {
  constructor(request) {
    this.request = request
  }

  async summary() {
    const tickets = await this.request.studio.getTickets({ is_open: true })
    return { open: tickets.count }
  }
}
