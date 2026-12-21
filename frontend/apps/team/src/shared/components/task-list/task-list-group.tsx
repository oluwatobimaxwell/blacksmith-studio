import { RecordList } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { FoldingGroup } from '@blacksmith/common/folding-group'
import type { LaneGroup } from '@/shared/utils/task-lanes'
import type { TaskListMarked } from './task-list'
import { TaskListItem } from './task-list-item'

interface Props {
  group: LaneGroup
  onTaskClick?: (task: Task) => void
  marked?: TaskListMarked
}

/** One lane of the list, folding, over its tasks a row each. Done starts folded, the work still to do being what the
 *  list is read for. */
export function TaskListGroup({ group, onTaskClick, marked }: Props) {
  const { lane, tasks } = group
  return (
    <FoldingGroup
      label={lane.label}
      icon={<TaskStatusIcon status={lane.id} size={13} />}
      count={tasks.length}
      defaultIsOpen={lane.id !== 'done'}
      isOnPage
    >
      <RecordList
        items={tasks}
        getItemKey={(task) => task.id}
        renderItem={(task) => (
          <TaskListItem task={task} mark={marked?.ids.has(task.id) ? marked.label : undefined} onClick={onTaskClick} />
        )}
        isOnPage
      />
    </FoldingGroup>
  )
}
