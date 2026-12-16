import { Badge, Flex, Text } from '@blacksmith/ui-kit'
import { TASK_STATUS_META, taskLockWords } from '../../utils'
import { TaskMark } from '../task-mark'
import type { TaskRunRow } from '../use-task-runs'
import { TaskPreviewWork } from './task-preview-work'

/** A task preview's top: its mark, code and status (or why it is locked), its title, and the work on it while a
 *  teammate has it. */
export function TaskPreviewHeader({ row }: { row: TaskRunRow }) {
  const { task } = row
  const status = TASK_STATUS_META[task.status]
  return (
    <Flex direction="column" gap="xs">
      <Flex align="center" gap="sm">
        <TaskMark task={task} run={row.run} />
        <Text fontSize="11.5px" fontFamily="mono" color="ink.faint" flex={1}>
          {task.code}
        </Text>
        {task.is_locked ? (
          <Badge intent="neutral" size="sm">
            {taskLockWords(task).short}
          </Badge>
        ) : (
          <Badge intent={status.badgeIntent} size="sm">
            {status.label}
          </Badge>
        )}
      </Flex>
      <Text fontSize="13.5px" fontWeight={600} color="ink">
        {task.title}
      </Text>
      <TaskPreviewWork row={row} />
    </Flex>
  )
}
