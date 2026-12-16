import { useMemo } from 'react'
import { useMe } from '@blacksmith/common/hooks'
import { useLocalStorage } from '@blacksmith/ui-kit'
import { useLiveTasksList } from '@/api/ws-v2'
import { useCurrentProject, useTaskMemberFilter } from '@/shared/hooks'
import { byBoardOrder } from '../utils/by-board-order'

/** The ticket's sprint, in a panel down the left of its page: open or put away as last left, and the sprint's tickets
 *  in board order, from the same live list the page steps through, everyone's or one person's, as last left. */
export function useSprintPanel(sprintId: string | undefined) {
  const { projectId } = useCurrentProject()
  const { data: me } = useMe()
  const [isOpen, setOpen] = useLocalStorage('task:sprint-panel-open', false)
  const [member, setMember] = useLocalStorage<string | null>('task:sprint-panel-member', null)
  const tasksQuery = useLiveTasksList({ projectId, sprintId })
  const all = useMemo(() => byBoardOrder(tasksQuery.data?.results ?? []), [tasksQuery.data])
  const narrowed = useTaskMemberFilter(all, member, me?.id ?? null)
  return {
    isOpen,
    toggle: () => setOpen(!isOpen),
    close: () => setOpen(false),
    tasks: narrowed.filteredTasks,
    member: {
      options: narrowed.options,
      hasUnassigned: narrowed.hasUnassigned,
      selected: member,
      setSelected: setMember,
    },
    isLoading: tasksQuery.isLoading,
  }
}

export type SprintPanelState = ReturnType<typeof useSprintPanel>
