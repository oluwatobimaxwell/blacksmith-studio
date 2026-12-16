import type { SessionTicket } from '@blacksmith/api'

/** Every ticket the chat worked went out in a pull request of its own, so the chat has none of its own to open. */
export function isOutPerTicket(tickets: readonly Pick<SessionTicket, 'pr_number'>[] | undefined): boolean {
  return tickets !== undefined && tickets.length > 0 && tickets.every((ticket) => ticket.pr_number)
}
