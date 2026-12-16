import { Badge, Flex, Heading, Text, useTextStyle } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { TASK_PRIORITY_META, TASK_STATUS_META } from '@/shared/utils'
import { StatusDot } from './status-dot'

/** The ticket's head: where it stands and how urgent it is in a line, over its title; its code is in the bar above. */
export function TaskHeading({ task }: { task: Task }) {
  const titleStyle = useTextStyle('taskTitle')
  const status = TASK_STATUS_META[task.status]
  const priority = TASK_PRIORITY_META[task.priority]
  return (
    <Flex direction="column" gap="sm">
      <Flex align="center" gap="sm" wrap="wrap">
        <Flex align="center" gap="6px">
          <StatusDot color={status.dotColor} />
          <Text as="span" fontSize="12.5px" color="ink.muted">
            {status.label}
          </Text>
        </Flex>
        {priority && (
          <Badge intent={priority.badgeIntent} size="sm">
            {priority.label}
          </Badge>
        )}
      </Flex>
      <Heading
        as="h1"
        fontSize={{ base: '24px', md: '30px' }}
        fontWeight={600}
        lineHeight="snug"
        letterSpacing="tight"
        color="ink"
        sx={titleStyle}
      >
        {task.title}
      </Heading>
    </Flex>
  )
}
