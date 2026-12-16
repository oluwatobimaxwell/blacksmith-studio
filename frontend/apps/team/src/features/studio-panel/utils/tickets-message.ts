import type { TicketRef } from '@/features/studio/composer/utils/ticket-ref'

const ONE = 'About this ticket:'
const SEVERAL = 'About these tickets:'

/** A message to a plain chat about tickets picked beside it: what was written, then each ticket by its code and title,
 *  for the agent to read. */
export function ticketsMessage(tickets: readonly TicketRef[], text: string): string {
  const said = text.trim()
  if (!tickets.length) return said
  const block = [
    tickets.length === 1 ? ONE : SEVERAL,
    ...tickets.map((ticket) => `- ${ticket.code}: ${ticket.title}`),
  ].join('\n')
  return [said, block].filter(Boolean).join('\n\n')
}
