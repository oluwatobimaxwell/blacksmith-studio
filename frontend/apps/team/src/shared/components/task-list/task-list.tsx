import { useMemo, type ReactNode } from 'react'
import type { Task } from '@blacksmith/api'
import { laneGroups } from '@/shared/utils/task-lanes'
import { ListFrame } from '@/shared/components/list-frame'
import { TaskListGroup } from './task-list-group'

interface Props {
  /** The tasks to show, already narrowed by whoever lists them. */
  tasks: readonly Task[]
  currentUserId: number | null
  /** What a click on a row does: opening the task on a sprint, picking it into the composer in a chat. */
  onTaskClick?: (task: Task) => void
  /** Shown in place of the list when there are no tasks. */
  empty?: ReactNode
  /** Tasks to set apart by an icon named by the label: the ones a chat works, in its Tickets tab. */
  marked?: TaskListMarked
}

export interface TaskListMarked {
  ids: ReadonlySet<string>
  label: string
}

/** Tasks under the board's lanes, in the order work moves, each lane a heading that folds, Done folded to start. One
 *  grid runs down every row, so its columns line up; on a phone only the status, code and title show. It only draws:
 *  which tasks, and what a click does, are the caller's. */
export function TaskList({ tasks, currentUserId, onTaskClick, empty = null, marked }: Props) {
  const groups = useMemo(() => laneGroups(tasks), [tasks])
  if (groups.length === 0) return <>{empty}</>
  return (
    <ListFrame>
      {groups.map((group) => (
        <TaskListGroup
          key={group.lane.id}
          group={group}
          currentUserId={currentUserId}
          onTaskClick={onTaskClick}
          marked={marked}
        />
      ))}
    </ListFrame>
  )
}
