import type { Task } from '@blacksmith/api'
import { Box } from '@chakra-ui/react'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { Flex, Text } from '@blacksmith/ui-kit'
import { TASK_STATUS_META } from '@/shared/utils'

interface Props {
  task: Task
  onPick: () => void
}

/** One open ticket in the composer's picker: where it stands, its code and its title. */
export function TicketRow({ task, onPick }: Props) {
  return (
    <Box
      as="button"
      type="button"
      onClick={onPick}
      display="flex"
      alignItems="center"
      gap="sm"
      w="full"
      px="sm"
      py="7px"
      borderRadius="md"
      textAlign="left"
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
    >
      <Flex title={TASK_STATUS_META[task.status].label} flexShrink={0}>
        <TaskStatusIcon status={task.status} size={13} />
      </Flex>
      <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" flexShrink={0}>
        {task.code}
      </Text>
      <Text as="span" fontSize="13px" color="ink" noOfLines={1} flex={1} minW={0}>
        {task.title}
      </Text>
    </Box>
  )
}
