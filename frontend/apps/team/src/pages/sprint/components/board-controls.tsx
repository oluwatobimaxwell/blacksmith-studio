import { HStack } from '@chakra-ui/react'
import { FilterMenu } from '@blacksmith/common/filter-menu'
import { MemberFilter } from '@/shared/components/member-filter'
import type { BoardView, SprintBoardModel } from '../hooks'
import { boardFilterOptions } from '../utils'
import { BOARD_LAYOUTS } from '../utils'
import { BoardLayoutSwitch } from './board-layout-switch'

interface Props {
  board: SprintBoardModel
  /** Which layout is drawn, and the switch between them, where the page offers one. */
  layout?: BoardView
  onLayoutChange?: (next: BoardView) => void
}

/** The board's controls on its page's head: where its tasks stand, whose they are, and the board or the list. The
 *  status filter shows once there is more than every task to pick. */
export function BoardControls({ board, layout, onLayoutChange }: Props) {
  const statuses = boardFilterOptions(board.counts, board.filter)
  return (
    <HStack spacing="xs">
      {statuses.length > 1 && (
        <FilterMenu label="Status" options={statuses} value={board.filter} onChange={board.setFilter} isOnPage />
      )}
      <MemberFilter
        ariaLabel="Whose tasks"
        options={board.assigneeOptions}
        hasUnassigned={board.hasUnassigned}
        selected={board.assignee}
        onChange={board.setAssignee}
        isOnPage
      />
      {layout && onLayoutChange && (
        <BoardLayoutSwitch value={layout} onChange={onLayoutChange} options={BOARD_LAYOUTS} />
      )}
    </HStack>
  )
}
