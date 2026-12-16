import { useDisclosure } from '@blacksmith/ui-kit'
import { useOpenTickets } from '@/api/hooks/tasks'
import { useTicketSearch } from '../../tickets/hooks/use-ticket-search'

/** Picking a ticket in the composer: open and shut, how many are open for the button, of the person the list is
 *  narrowed to or everyone's, and the search over the project's open tickets, read while it is open. */
export function useTicketPicker(projectId: string) {
  const menu = useDisclosure()
  const search = useTicketSearch(projectId, menu.isOpen)
  const counted = useOpenTickets({ projectId, assigneeUserId: search.assigneeUserId, enabled: search.isReady })
  return {
    ...menu,
    onClose: () => {
      search.setQuery('')
      menu.onClose()
    },
    search,
    /** The open tickets the list shows, for the button's count. */
    count: counted.data?.count ?? 0,
  }
}
