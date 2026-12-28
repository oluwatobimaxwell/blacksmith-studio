import { VStack } from '@chakra-ui/react'
import type { Task, TaskStatusEnum } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { shownTickets } from '../../utils'
import { StageEmptyLine } from '../stage-empty-line'
import { StageTicket } from './stage-ticket'

interface Props {
  stage: TaskStatusEnum
  tasks: Task[]
  onOpen: (task: Task) => void
}

/** The tickets in a stage, the first few, then how many more; what an empty stage waits for. */
export function StageTickets({ stage, tasks, onOpen }: Props) {
  if (tasks.length === 0) return <StageEmptyLine stage={stage} />
  const { shown, more } = shownTickets(tasks)
  return (
    <VStack align="stretch" spacing="none" px="xs" pb="sm">
      {shown.map((task) => (
        <StageTicket key={task.id} task={task} onOpen={onOpen} />
      ))}
      {more > 0 && (
        <Text fontSize="12px" color="ink.faint" px="sm" pt="xs">
          {more} more
        </Text>
      )}
    </VStack>
  )
}
