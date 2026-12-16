import { ListTodo } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { CountPill } from '@/shared/components/count-pill'
import { useTicketPicker } from '../hooks/use-ticket-picker'
import { ticketRefOf, type TicketRef } from '../utils/ticket-ref'
import { TicketList } from '../../tickets/components/ticket-list'
import { TicketSearchBar } from '../../tickets/components/ticket-search-bar'
import { PickerFoot } from './picker-foot'
import { TrayPicker } from './tray-picker'

interface Props {
  projectId: string
  onPick: (ticket: TicketRef) => void
  /** The chat's Tickets tab, opened from the foot. */
  onOpenAll: (() => void) | null
  isDisabled?: boolean
}

/** A tool in a codebase chat's composer, with how many tickets are open, yours or everyone's as the list is toggled:
 *  one of the project's open tickets, found by its code or title, picked to hand to the chat with the next message; all
 *  of them, and the chat's own, a click away in its Tickets tab. */
export function TicketPicker({ projectId, onPick, onOpenAll, isDisabled = false }: Props) {
  const picker = useTicketPicker(projectId)
  return (
    <TrayPicker
      label={picker.count ? `Tickets, ${picker.count} ${picker.search.isMine ? 'of yours ' : ''}open` : 'Tickets'}
      tooltip="Tickets"
      icon={<ListTodo size={15} aria-hidden />}
      badge={picker.count ? <CountPill count={picker.count} /> : undefined}
      isOpen={picker.isOpen}
      onOpen={picker.onOpen}
      onClose={picker.onClose}
      isDisabled={isDisabled}
    >
      <Box p="sm" borderBottom="1px solid" borderColor="border.subtle">
        <TicketSearchBar search={picker.search} autoFocus />
      </Box>
      <Box maxH="320px" overflowY="auto" p="xs">
        <TicketList
          search={picker.search}
          onPick={(task) => {
            onPick(ticketRefOf(task))
            picker.onClose()
          }}
        />
      </Box>
      {onOpenAll && <PickerFoot label="All tickets" onOpen={onOpenAll} onClose={picker.onClose} />}
    </TrayPicker>
  )
}
