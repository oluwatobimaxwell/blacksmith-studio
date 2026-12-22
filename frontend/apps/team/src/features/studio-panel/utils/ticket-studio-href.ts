/** The address's ticket the studio puts in its composer, to be started there; apart from `ticket`, the one open in the
 *  Tickets tab. */
export const START_TICKET_PARAM = 'start'

/** Where a ticket no chat has worked yet goes: the new chat at `newChatPath`, with the ticket waiting in its composer. */
export function ticketStudioHref(newChatPath: string, taskId: string): string {
  return `${newChatPath}?${new URLSearchParams({ [START_TICKET_PARAM]: taskId })}`
}
