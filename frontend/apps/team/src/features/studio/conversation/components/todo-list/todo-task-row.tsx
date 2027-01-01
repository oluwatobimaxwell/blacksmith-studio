import { Box, Flex } from '@chakra-ui/react'
import type { TodoTask } from '@blacksmith/common'
import { Text } from '@blacksmith/ui-kit'
import { TODO_TASK_LOOK } from '../../utils/todo-task-look'

/** One task of the agent's list: a mark for where it stands, and what it is. */
export function TodoTaskRow({ task }: { task: TodoTask }) {
  const look = TODO_TASK_LOOK[task.status]
  const Icon = look.icon
  return (
    <Flex align="flex-start" gap="sm" minW={0}>
      <Box
        as="span"
        role="img"
        aria-label={look.label}
        display="inline-flex"
        h="20px"
        alignItems="center"
        color={look.iconColor}
        flexShrink={0}
      >
        <Icon size={13} aria-hidden />
      </Box>
      <Text
        fontSize="13px"
        lineHeight="20px"
        color={look.color}
        textDecoration={look.isStruck ? 'line-through' : undefined}
        minW={0}
      >
        {task.subject}
      </Text>
    </Flex>
  )
}
