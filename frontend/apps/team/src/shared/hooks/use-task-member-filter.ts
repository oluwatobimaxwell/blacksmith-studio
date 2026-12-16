import { useMemo } from 'react'
import type { Task } from '@blacksmith/api'
import { filterTasksByMember, memberOptionsOfTasks } from '../utils/member-filter'

/** Loaded tasks narrowed to whoever is picked, with who can be picked: those holding any of them, people and agents
 *  alike, and unassigned when some are held by no one. */
export function useTaskMemberFilter(tasks: Task[], selected: string | null, currentUserId: number | null) {
  const options = useMemo(() => memberOptionsOfTasks(tasks, currentUserId), [tasks, currentUserId])
  const hasUnassigned = useMemo(() => tasks.some((task) => !task.assignee), [tasks])
  const filteredTasks = useMemo(() => filterTasksByMember(tasks, selected), [tasks, selected])
  return { options, hasUnassigned, filteredTasks }
}
