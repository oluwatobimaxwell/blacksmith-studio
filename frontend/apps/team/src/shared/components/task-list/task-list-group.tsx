import { Box } from '@chakra-ui/react'
import type { Task } from '@blacksmith/api'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { FoldingGroup } from '@/shared/components/folding-group'
import type { LaneGroup } from '@/shared/utils/task-lanes'
import type { TaskListMarked } from './task-list'
import { TaskListItem } from './task-list-item'

interface Props {
  group: LaneGroup
  currentUserId: number | null
  onTaskClick?: (task: Task) => void
  marked?: TaskListMarked
}

/** One lane of the list, folding, over its tasks a row each. Done starts folded, the work still to do being what the
 *  list is read for. */
export function TaskListGroup({ group, currentUserId, onTaskClick, marked }: Props) {
  const { lane, tasks } = group
  return (
    <FoldingGroup
      label={lane.label}
      icon={<TaskStatusIcon status={lane.id} size={13} />}
      count={tasks.length}
      defaultIsOpen={lane.id !== 'done'}
    >
      <Box as="ul" listStyleType="none">
        {tasks.map((task) => (
          <Box as="li" key={task.id}>
            <TaskListItem
              task={task}
              isYours={currentUserId !== null && task.assignee_user === currentUserId}
              mark={marked?.ids.has(task.id) ? marked.label : undefined}
              onClick={onTaskClick}
            />
          </Box>
        ))}
      </Box>
    </FoldingGroup>
  )
}
