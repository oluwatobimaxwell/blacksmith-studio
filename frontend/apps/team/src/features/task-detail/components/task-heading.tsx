import { Badge, Flex, Heading, Text, useTextStyle } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { useCurrentProject } from '@/shared/hooks'
import { TASK_PRIORITY_META, TASK_STATUS_META } from '@/shared/utils'
import { StatusDot } from './status-dot'

/** The ticket's head: its title, under where it stands and how urgent it is on a sprint; on Flow the rail's Flow
 *  track and facts say those, so the title stands alone. Its code is in the bar above. */
export function TaskHeading({ task }: { task: Task }) {
  const titleStyle = useTextStyle('taskTitle')
  const status = TASK_STATUS_META[task.status]
  const priority = TASK_PRIORITY_META[task.priority]
  const isFlow = useCurrentProject().project?.is_flow === true
  return (
    <Flex direction="column" gap="sm">
      {!isFlow && (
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
      )}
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
