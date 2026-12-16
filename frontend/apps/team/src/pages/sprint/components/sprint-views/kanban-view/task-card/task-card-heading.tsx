import { GripVertical } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'

/** The card's head: where the ticket stands, its title, and the grip that says the card moves. */
export function TaskCardHeading({ task }: { task: Task }) {
  return (
    <Flex align="flex-start" gap="sm" minW={0}>
      <Box pt="3px" flexShrink={0}>
        <TaskStatusIcon status={task.status} size={14} />
      </Box>
      <Text
        as="span"
        flex={1}
        minW={0}
        fontSize="14px"
        fontWeight={600}
        color="ink"
        lineHeight="1.35"
        letterSpacing="-0.005em"
        noOfLines={2}
      >
        {task.title}
      </Text>
      <Box aria-hidden pt="2px" flexShrink={0} color="ink.faint">
        <GripVertical size={15} />
      </Box>
    </Flex>
  )
}
