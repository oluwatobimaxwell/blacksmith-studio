import { useOpenTickets } from '@/api/hooks/tasks'
import { useTicketSearch } from '../../tickets/hooks/use-ticket-search'

/** Picking a ticket in the `+` menu, where one can be picked (`canPick`): how many are open for its row, of the person
 *  the list is narrowed to or everyone's, and the search over the project's open tickets, read while the list shows
 *  (`isShown`), the count only while the menu is open (`isMenuOpen`). */
export function useTicketPicker(projectId: string, canPick: boolean, isShown: boolean, isMenuOpen: boolean) {
  const search = useTicketSearch(projectId, canPick && isShown)
  const counted = useOpenTickets({
    projectId,
    assigneeUserId: search.assigneeUserId,
    enabled: canPick && isMenuOpen && search.isReady,
  })
  return {
    search,
    /** The open tickets the list shows, for the row's count. */
    count: counted.data?.count ?? 0,
  }
}
