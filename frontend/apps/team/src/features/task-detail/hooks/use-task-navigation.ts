import { useMemo } from 'react'
import type { Task } from '@blacksmith/api'
import { useLiveTasksList } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'
import { byBoardOrder } from '../utils/by-board-order'

interface UseTaskNavigationArgs {
  sprintId: string | undefined
  currentTaskId: string | undefined
}

export interface TaskNavRef {
  id: string
  code: string
  title: string
}

interface TaskNavigation {
  prev: TaskNavRef | null
  next: TaskNavRef | null
  position: number | null
  total: number
  isLoading: boolean
}

const EMPTY: TaskNavigation = {
  prev: null,
  next: null,
  position: null,
  total: 0,
  isLoading: false,
}

/** Prev/next task in the current sprint, plus position context.
 *  Sorted by board `order` so the navigation mirrors what the user
 *  sees on the sprint board. */
export function useTaskNavigation({ sprintId, currentTaskId }: UseTaskNavigationArgs): TaskNavigation {
  const { projectId } = useCurrentProject()
  const tasksQuery = useLiveTasksList({ projectId, sprintId })

  return useMemo(() => {
    if (!sprintId || !currentTaskId) return EMPTY
    const tasks = tasksQuery.data?.results ?? []
    if (tasks.length === 0) return { ...EMPTY, isLoading: tasksQuery.isLoading }

    const sorted = byBoardOrder(tasks)
    const idx = sorted.findIndex((t) => t.id === currentTaskId)
    if (idx === -1) return { ...EMPTY, total: sorted.length, isLoading: tasksQuery.isLoading }

    return {
      prev: idx > 0 ? toRef(sorted[idx - 1]!) : null,
      next: idx < sorted.length - 1 ? toRef(sorted[idx + 1]!) : null,
      position: idx + 1,
      total: sorted.length,
      isLoading: tasksQuery.isLoading,
    }
  }, [sprintId, currentTaskId, tasksQuery.data, tasksQuery.isLoading])
}

function toRef(task: Task): TaskNavRef {
  return { id: task.id, code: task.code, title: task.title }
}
