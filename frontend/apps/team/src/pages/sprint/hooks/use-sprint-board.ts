import { useCallback, useMemo } from 'react'
import { useStateParams } from '@blacksmith/common/hooks'
import { useTaskMemberFilter } from '@/shared/hooks'
import { getBoardFilterCounts, normalizeBoardFilter } from './use-board-filter'
import { useSprintBoardData } from './use-sprint-board-data'

/** Each default is dropped from the address, so an unfiltered board has a clean one. */
const BOARD_DEFAULTS = { filter: 'all', assignee: '' } as const

/**
 * A sprint's or the backlog's tasks and how they are narrowed, kept in the address so what is shown can be shared and
 * survives a reload: by whose they are, then by where they stand within those. The head shows the filters and the
 * board the tasks, so both read this.
 */
export function useSprintBoard({ sprintId }: { sprintId: string | undefined }) {
  const { tasks, currentUserId, isLoading, errorMessage } = useSprintBoardData({ sprintId })
  const [params, setParams] = useStateParams(BOARD_DEFAULTS)
  const filter = normalizeBoardFilter(params.filter)
  const assignee = params.assignee || null
  const setFilter = useCallback((next: string) => setParams({ filter: normalizeBoardFilter(next) }), [setParams])
  const setAssignee = useCallback((next: string | null) => setParams({ assignee: next ?? '' }), [setParams])

  const members = useTaskMemberFilter(tasks, assignee, currentUserId)
  const visibleTasks = members.filteredTasks
  const counts = useMemo(() => getBoardFilterCounts(visibleTasks, currentUserId), [visibleTasks, currentUserId])

  return {
    tasks: visibleTasks,
    currentUserId,
    isLoading,
    errorMessage,
    filter,
    setFilter,
    counts,
    assignee,
    setAssignee,
    assigneeOptions: members.options,
    hasUnassigned: members.hasUnassigned,
  }
}

export type SprintBoardModel = ReturnType<typeof useSprintBoard>
