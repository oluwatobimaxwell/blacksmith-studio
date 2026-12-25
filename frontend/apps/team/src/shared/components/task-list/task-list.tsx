import { useMemo, type ReactNode } from 'react'
import type { Task } from '@blacksmith/api'
import { laneGroups } from '@/shared/utils/task-lanes'
import { Flex } from '@chakra-ui/react'
import { TaskListGroup } from './task-list-group'

interface Props {
  /** The tasks to show, already narrowed by whoever lists them. */
  tasks: readonly Task[]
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

/** Tasks under the board's lanes, in the order work moves, each lane a heading that folds over its rows, Done folded
 *  to start, all on the page with no card round them. It only draws: which tasks, and what a click does, are the
 *  caller's. */
export function TaskList({ tasks, onTaskClick, empty = null, marked }: Props) {
  const groups = useMemo(() => laneGroups(tasks), [tasks])
  if (groups.length === 0) return <>{empty}</>
  return (
    <Flex direction="column" gap="lg">
      {groups.map((group) => (
        <TaskListGroup
          key={group.lane.id}
          status={group.lane.id}
          label={group.lane.label}
          tasks={group.tasks}
          onTaskClick={onTaskClick}
          marked={marked}
        />
      ))}
    </Flex>
  )
}
