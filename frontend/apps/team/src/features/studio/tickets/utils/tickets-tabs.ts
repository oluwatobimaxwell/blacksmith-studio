/** What the Tickets tab shows: the project's work (its sprints and backlog, where its place is open), or the tickets
 *  this chat works. */
export type TicketsTab = 'open' | 'chat'

export const asTicketsTab = (value: string): TicketsTab => (value === 'chat' ? 'chat' : 'open')
