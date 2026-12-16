import type { SessionTicket } from '@blacksmith/api'
import type { TicketRef } from './ticket-ref'

/** Whether handing `ticket` to a chat asks first where to work it: only when the chat already works another one. A
 *  chat with no ticket yet takes it, and one already working it carries on, with nothing to ask. */
export function asksWhereToWork(ticket: TicketRef, worked: readonly SessionTicket[]): boolean {
  return worked.length > 0 && !worked.some((each) => each.task_id === ticket.id)
}
