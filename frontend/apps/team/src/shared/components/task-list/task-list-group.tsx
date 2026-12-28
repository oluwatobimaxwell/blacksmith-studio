import type { ReactNode } from 'react'
import type { Task, TaskStatusEnum } from '@blacksmith/api'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { FoldingGroup } from '@blacksmith/common/folding-group'
import type { TaskListMarked } from './task-list'
import { TaskRows } from './task-rows'

interface Props {
  /** The lane or stage the group is, for its mark; Done starts folded. */
  status: TaskStatusEnum
  label: string
  tasks: Task[]
  /** Beside the label; the number of tasks by default, a stage's count against its limit on Flow. */
  count?: ReactNode
  onTaskClick?: (task: Task) => void
  marked?: TaskListMarked
}

/** One lane or stage of the list, folding, over its tasks a row each. Done starts folded, the work still to do being
 *  what the list is read for. */
export function TaskListGroup({ status, label, tasks, count = tasks.length, onTaskClick, marked }: Props) {
  return (
    <FoldingGroup
      label={label}
      icon={<TaskStatusIcon status={status} size={13} />}
      count={count}
      defaultIsOpen={status !== 'done'}
      isOnPage
    >
      <TaskRows tasks={tasks} onTaskClick={onTaskClick} marked={marked} />
    </FoldingGroup>
  )
}
