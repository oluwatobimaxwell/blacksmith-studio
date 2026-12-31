/** The keys of what the screens read from the app's backend, so a change can refresh it. */
export const queryKeys = {
  ticketSummary: ['server', 'ticket-summary'],
  ticketNote: (ticketId: string) => ['server', 'ticket-note', ticketId],
} as const
