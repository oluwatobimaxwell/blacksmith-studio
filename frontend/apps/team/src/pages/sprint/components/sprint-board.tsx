import { memo, useCallback, useMemo } from 'react'
import { Alert, Flex } from '@blacksmith/ui-kit'
import { useStateParams } from '@blacksmith/common/hooks'
import { useTaskMemberFilter } from '@/shared/hooks'
import {
  getBoardFilterCounts,
  normalizeBoardFilter,
  useSprintBoardData,
  type BoardFilter,
  type BoardView,
} from '../hooks'
import { BoardSkeleton } from './board-skeleton'
import { BoardLayoutSwitch } from './board-layout-switch'
import { BoardToolbar } from './board-toolbar'
import { SprintView } from './sprint-views'

// URL-backed board state so what you're looking at is shareable and
// survives a reload. `filter` = the status pill, `assignee` = the
// assignee dropdown. Each default is dropped from the URL by
// `useStateParams`, so a pristine board has a clean address bar.
//
// `view` is the page's: it owns the `?layout=` it is kept in, and
// passes the switch's handler down where it offers one.
const BOARD_DEFAULTS = { filter: 'all', assignee: '' } as const

interface SprintBoardProps {
  sprintId: string
  /** Which layout to draw. Owned by the page. */
  view: BoardView
  /** Switches between the board and the list from the toolbar; left out where the layout is fixed. */
  onViewChange?: (next: BoardView) => void
  /** When the sprint is archived, server rejects mutations — disable
   *  DnD so the UI doesn't promise something it can't deliver. */
  isReadOnly?: boolean
  onTaskClick?: (task: import('@blacksmith/api').Task) => void
}

/**
 * Sprint board chrome + body. Owns its own task + current-user query
 * via `useSprintBoardData`. The page-level "Sprint board" heading and
 * the `N tasks · date range` caption that v1 carried are gone — the
 * toolbar's stat strip is the only signal of board state above the
 * board.
 */
export const SprintBoard = memo(function SprintBoard({
  sprintId,
  view,
  onViewChange,
  isReadOnly = false,
  onTaskClick,
}: SprintBoardProps) {
  const { tasks, currentUserId, isLoading, errorMessage } = useSprintBoardData({
    sprintId,
  })
  const [params, setParams] = useStateParams(BOARD_DEFAULTS)
  const activeFilter = normalizeBoardFilter(params.filter)
  const selectedAssignee = params.assignee || null
  const setActiveFilter = useCallback((next: BoardFilter) => setParams({ filter: next }), [setParams])
  const setSelectedAssignee = useCallback((next: string | null) => setParams({ assignee: next ?? '' }), [setParams])
  // Reset both keys in one setParams write — two sequential calls would
  // race (react-router's setter reads the render-time snapshot, so the
  // second clobbers the first and only one key actually clears).
  // The page's `?view=` is deliberately untouched: clearing filters is
  // about which tasks you see, not how you're looking at them.
  const clearFilters = useCallback(() => setParams({ filter: 'all', assignee: '' }), [setParams])

  // Assignee narrows the task set first (options come from the full
  // list); the status pills then filter within it.
  const assignee = useTaskMemberFilter(tasks, selectedAssignee, currentUserId)
  const visibleTasks = assignee.filteredTasks

  const filterCounts = useMemo(() => getBoardFilterCounts(visibleTasks, currentUserId), [visibleTasks, currentUserId])

  if (isLoading) return <BoardSkeleton view={view} />

  return (
    <Flex direction="column" gap="lg">
      <BoardToolbar
        filterCounts={filterCounts}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        assigneeOptions={assignee.options}
        hasUnassigned={assignee.hasUnassigned}
        selectedAssignee={selectedAssignee}
        onAssigneeChange={setSelectedAssignee}
        onClearFilters={clearFilters}
        layoutSwitch={onViewChange && <BoardLayoutSwitch value={view} onChange={onViewChange} />}
      />
      {errorMessage && <Alert intent="danger">{errorMessage}</Alert>}
      <SprintView
        view={view}
        sprintId={sprintId}
        tasks={visibleTasks}
        currentUserId={currentUserId}
        isReadOnly={isReadOnly}
        activeFilter={activeFilter}
        onTaskClick={onTaskClick}
      />
    </Flex>
  )
})
