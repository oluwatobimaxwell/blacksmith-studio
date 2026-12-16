import { X } from 'lucide-react'
import type { Task } from '@blacksmith/api'
import { Flex, IconButton, Text } from '@blacksmith/ui-kit'
import { TaskStatusIcon } from '@blacksmith/common/task-status-icon'
import { AssigneePicker } from '@/shared/components/assignee-picker'

interface Props {
  task: Task
  projectId: string
  currentUserId: number | null
  isStarting: boolean
  onRemove: () => void
}

/** A ticket dropped on the chat, attached above what is being written as a card: which ticket and who owns it, changed
 *  right here; taken off with its ✕. */
export function DroppedTicketCard({ task, projectId, currentUserId, isStarting, onRemove }: Props) {
  return (
    <Flex
      direction="column"
      gap="sm"
      w="full"
      p="sm"
      pl="md"
      borderRadius="md"
      bg="surface.paper"
      border="1px solid"
      borderColor="border.subtle"
    >
      <Flex align="center" gap="sm" minW={0}>
        <TaskStatusIcon status={task.status} size={13} />
        <Text as="span" fontFamily="mono" fontSize="11.5px" color="ink.faint" flexShrink={0}>
          {task.code}
        </Text>
        <Text as="span" fontSize="13px" fontWeight={600} color="ink" noOfLines={1} minW={0} flex={1} title={task.title}>
          {task.title}
        </Text>
        <IconButton
          aria-label="Take the ticket off"
          icon={<X size={14} aria-hidden />}
          variant="ghost"
          size="xs"
          onClick={onRemove}
          isDisabled={isStarting}
        />
      </Flex>
      <Flex align="center" gap="sm">
        <Text as="span" fontSize="12px" color="ink.faint">
          Owner
        </Text>
        <AssigneePicker task={task} projectId={projectId} currentUserId={currentUserId} isReadOnly={isStarting} />
      </Flex>
    </Flex>
  )
}
