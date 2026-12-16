import { Box } from '@chakra-ui/react'
import { Flex, SearchInput } from '@blacksmith/ui-kit'
import { MemberFilter } from '@/shared/components/member-filter'
import type { TicketSearch } from '../hooks/use-ticket-search'

/** The search over open tickets, and at its right whose it lists: one person's, yours by default, or everyone's. */
export function TicketSearchBar({ search, autoFocus = false }: { search: TicketSearch; autoFocus?: boolean }) {
  return (
    <Flex align="center" gap="xs">
      <Box flex={1} minW={0}>
        <SearchInput
          autoFocus={autoFocus}
          value={search.query}
          onChange={(event) => search.setQuery(event.target.value)}
          onClear={() => search.setQuery('')}
          placeholder="Search tickets by code or title"
          aria-label="Search tickets"
          variant="filled"
        />
      </Box>
      <MemberFilter
        ariaLabel="Whose tickets"
        options={search.member.options}
        selected={search.member.selected}
        onChange={search.member.setSelected}
      />
    </Flex>
  )
}
