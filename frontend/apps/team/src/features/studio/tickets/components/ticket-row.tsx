import type { Task } from '@blacksmith/api'
import { Box } from '@chakra-ui/react'
import { TicketLine } from './ticket-line'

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
      w="full"
      px="sm"
      py="7px"
      borderRadius="md"
      textAlign="left"
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'border.focus' }}
    >
      <TicketLine task={task} />
    </Box>
  )
}
