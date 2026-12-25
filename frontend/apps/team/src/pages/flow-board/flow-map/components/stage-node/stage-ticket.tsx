import { memo } from 'react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import type { Task } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { useTicketWorking } from '@/stores'

interface Props {
  task: Task
  onOpen: (task: Task) => void
}

/** A ticket in its stage, opened with a click: its code and title, marked while one of its actions runs. */
export const StageTicket = memo(function StageTicket({ task, onOpen }: Props) {
  const isWorking = useTicketWorking(task.id)
  return (
    <HStack
      as="button"
      type="button"
      className="nodrag nopan"
      onClick={(event) => {
        // The ticket, not its stage: a click on the stage lists its tickets.
        event.stopPropagation()
        onOpen(task)
      }}
      spacing="sm"
      align="start"
      w="full"
      px="sm"
      py="xs"
      borderRadius="sm"
      textAlign="left"
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
      aria-label={`${task.code} ${task.title}`}
    >
      <Box
        w="6px"
        h="6px"
        mt="7px"
        borderRadius="full"
        flexShrink={0}
        bg={isWorking ? 'accent' : 'border'}
        aria-hidden
      />
      <VStack as="span" align="start" spacing="none" flex={1} minW={0}>
        <Text as="span" fontSize="13px" color="ink" noOfLines={2}>
          {task.title}
        </Text>
        <Text as="span" fontSize="11px" fontFamily="mono" color="ink.faint">
          {task.code}
        </Text>
      </VStack>
    </HStack>
  )
})
