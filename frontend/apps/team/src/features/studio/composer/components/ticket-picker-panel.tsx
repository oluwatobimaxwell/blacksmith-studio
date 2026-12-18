import { Box } from '@chakra-ui/react'
import type { TicketSearch } from '../../tickets/hooks/use-ticket-search'
import { ticketRefOf, type TicketRef } from '../utils/ticket-ref'
import { TicketList } from '../../tickets/components/ticket-list'
import { TicketSearchBar } from '../../tickets/components/ticket-search-bar'
import { PickerFoot } from './picker-foot'

interface Props {
  search: TicketSearch
  onPick: (ticket: TicketRef) => void
  /** The chat's Tickets tab, opened from the foot. */
  onOpenAll: (() => void) | null
  onClose: () => void
}

/** The project's open tickets in the `+` menu, yours or everyone's, found by code or title: one picked goes to the
 *  chat with the next message, and all of them are a click away in its Tickets tab. */
export function TicketPickerPanel({ search, onPick, onOpenAll, onClose }: Props) {
  return (
    <>
      <Box p="sm" borderBottom="1px solid" borderColor="border.subtle">
        <TicketSearchBar search={search} autoFocus />
      </Box>
      <Box maxH="320px" overflowY="auto" p="xs">
        <TicketList
          search={search}
          onPick={(task) => {
            onPick(ticketRefOf(task))
            onClose()
          }}
        />
      </Box>
      {onOpenAll && <PickerFoot label="All tickets" onOpen={onOpenAll} onClose={onClose} />}
    </>
  )
}
