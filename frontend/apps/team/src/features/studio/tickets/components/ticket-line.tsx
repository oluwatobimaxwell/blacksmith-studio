import type { Task } from '@blacksmith/api'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { Flex, Text } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '@/shared/utils'

/** A ticket in a picker's line: where it stands, its code and its title. */
export function TicketLine({ task }: { task: Pick<Task, 'status' | 'code' | 'title'> }) {
  return (
    <Flex align="center" gap="sm" w="full" minW={0}>
      <Flex title={TASK_STATUS_META[task.status].label} flexShrink={0}>
        <TaskStatusIcon status={task.status} size={13} />
      </Flex>
      <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" flexShrink={0}>
        {task.code}
      </Text>
      <Text as="span" fontSize="13px" color="ink" noOfLines={1} flex={1} minW={0}>
        {task.title}
      </Text>
    </Flex>
  )
}
