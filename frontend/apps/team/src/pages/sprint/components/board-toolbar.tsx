import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { Button } from '@blacksmith/ui-kit'
import { MemberFilter } from '@/shared/components/member-filter'
import { MEMBER_ANYONE, type MemberOption } from '@/shared/utils/member-filter'
import type { BoardFilterCounts, BoardFilter } from '../hooks'
import { BoardFilters } from './board-filters'

interface BoardToolbarProps {
  /** Per-filter counts derived client-side from the loaded tasks. */
  filterCounts: BoardFilterCounts
  activeFilter: BoardFilter
  onFilterChange: (next: BoardFilter) => void
  /** Assignee filter — narrows the board to one person's tasks. */
  assigneeOptions: MemberOption[]
  hasUnassigned: boolean
  selectedAssignee: string | null
  onAssigneeChange: (next: string | null) => void
  /** Resets status + assignee in a single write — see `SprintBoard`. */
  onClearFilters: () => void
  /** At the right end: the switch between the board and the list, where the page offers one. */
  layoutSwitch?: ReactNode
}

/**
 * One line above the board: what is shown on the left, whose work on
 * the right, a hairline underneath.
 *
 * The filled `Surface` band is gone, and so is the progress line that
 * sat above it. That line spelled "1/5 DONE · 1 IN FLIGHT" in tracked
 * monospace capitals — the last of a treatment the rest of the page
 * dropped for legibility — and said what the dashboard's figures
 * already say, with counts the filters themselves now carry.
 *
 * `Clear` appears only when something is filtered, and only earns its
 * place because "All" resets the status but not the assignee; it
 * resets both.
 */
export function BoardToolbar({
  filterCounts,
  activeFilter,
  onFilterChange,
  assigneeOptions,
  hasUnassigned,
  selectedAssignee,
  onAssigneeChange,
  onClearFilters,
  layoutSwitch,
}: BoardToolbarProps) {
  const hasActiveFilters = activeFilter !== 'all' || selectedAssignee !== MEMBER_ANYONE

  return (
    <Flex
      as="section"
      align={{ base: 'flex-start', md: 'center' }}
      justify="space-between"
      direction={{ base: 'column', md: 'row' }}
      gap="md"
      pb="md"
      borderBottom="1px solid"
      borderColor="border.subtle"
    >
      <BoardFilters active={activeFilter} counts={filterCounts} onChange={onFilterChange} />

      <Flex align="center" gap="lg" flexShrink={0}>
        <MemberFilter
          ariaLabel="Whose tasks"
          options={assigneeOptions}
          hasUnassigned={hasUnassigned}
          selected={selectedAssignee}
          onChange={onAssigneeChange}
        />
        {hasActiveFilters && (
          <Button
            variant="link"
            fontSize="13px"
            color="ink.muted"
            onClick={onClearFilters}
            _hover={{ color: 'ink', textDecoration: 'underline' }}
          >
            Clear
          </Button>
        )}
        {layoutSwitch}
      </Flex>
    </Flex>
  )
}
