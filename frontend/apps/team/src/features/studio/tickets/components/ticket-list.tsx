import type { Task } from '@blacksmith/api'
import { Flex } from '@blacksmith/ui-kit'
import { PickerSkeleton } from '@/shared/components/picker-skeleton'
import type { TicketSearch } from '../hooks/use-ticket-search'
import { TicketRow } from './ticket-row'
import { TicketsEmpty } from './tickets-empty'

interface Props {
  search: TicketSearch
  onPick: (task: Task) => void
}

/** The open tickets a search found, as short rows for the composer's picker, each picked with a click, or why there
 *  are none. */
export function TicketList({ search, onPick }: Props) {
  if (search.isLoading) return <PickerSkeleton />
  if (!search.tickets.length) return <TicketsEmpty search={search} />
  return (
    <Flex direction="column" aria-label="Open tickets">
      {search.tickets.map((task) => (
        <TicketRow key={task.id} task={task} onPick={() => onPick(task)} />
      ))}
    </Flex>
  )
}
