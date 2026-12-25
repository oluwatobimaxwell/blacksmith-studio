import type { TaskLink } from '@blacksmith/api'

/** What an arrow says: the ticket it goes to and its key, or that there is none that way. */
export function stepLabel(way: 'Previous' | 'Next', ticket: TaskLink | null, key: string): string {
  return ticket ? `${way}: ${ticket.code} (${key})` : `No ${way.toLowerCase()} ticket`
}
