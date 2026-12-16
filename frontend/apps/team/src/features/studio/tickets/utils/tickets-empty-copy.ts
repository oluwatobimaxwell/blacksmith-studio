import type { TicketSearch } from '../hooks/use-ticket-search'

/** Why a search over open tickets found none: what was typed matched nothing, the person picked has none open, or
 *  none are open at all. */
export type TicketsEmptyKind = 'search' | 'person' | 'none'

/** What to say when a search over open tickets finds none, `where` naming the sprint searched (" in the backlog"). */
export function ticketsEmptyCopy(
  search: TicketSearch,
  where = '',
): { kind: TicketsEmptyKind; title: string; description: string } {
  if (search.query) {
    return {
      kind: 'search',
      title: 'No ticket matches',
      description: `No open ticket matches “${search.query}”${where}. Try its code or other words from its title.`,
    }
  }
  if (search.isMine) {
    return { kind: 'person', title: 'None of yours open', description: `None of your tickets are open${where}.` }
  }
  if (search.assigneeUserId !== null) {
    return {
      kind: 'person',
      title: `None of ${search.member.label}'s open`,
      description: `None of ${search.member.label}'s tickets are open${where}.`,
    }
  }
  return where
    ? { kind: 'none', title: 'No open tickets', description: `Every ticket${where} is done, or still a draft.` }
    : { kind: 'none', title: 'No open tickets', description: 'No open tickets on this project.' }
}
