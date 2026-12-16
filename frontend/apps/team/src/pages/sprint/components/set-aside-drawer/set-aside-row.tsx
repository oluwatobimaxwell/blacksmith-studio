import { Trash2 } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Badge, Button, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'

interface SetAsideRowProps {
  task: Task
  /** Everything here can come back. The drawer holds exactly what the
   *  board doesn't show, and a task is only ever in it because someone
   *  put it there or it never got accepted — both are decisions worth
   *  being able to reverse. */
  onRestore: (task: Task) => void
  onDelete: (task: Task) => void
  /** Whether this viewer may delete the row — resolved by the delete
   *  prompt hook, which owns the rule. */
  canDelete: boolean
  isBusy: boolean
}

export function SetAsideRow({ task, onRestore, onDelete, canDelete, isBusy }: SetAsideRowProps) {
  const isCancelled = task.status === 'cancelled'

  return (
    <Flex
      align="flex-start"
      justify="space-between"
      gap="md"
      py="md"
      borderBottomWidth="1px"
      borderColor="border.subtle"
    >
      <Box minW={0}>
        <Flex align="center" gap="sm" mb="xs">
          <Badge intent={isCancelled ? 'neutral' : 'warning'} size="sm">
            {isCancelled ? 'Cancelled' : 'Not started'}
          </Badge>
          {task.code && (
            <Text variant="mono" fontSize="11px" color="ink.faint">
              {task.code}
            </Text>
          )}
        </Flex>
        <Text fontSize="14px" fontWeight={600} noOfLines={2}>
          {task.title}
        </Text>
      </Box>

      <Flex gap="sm" align="center" flexShrink={0}>
        <Button variant="subtle" size="sm" isDisabled={isBusy} onClick={() => onRestore(task)}>
          Restore
        </Button>
        {/* Deleting is final and reserved for project-management
            authority, so the row only offers it to someone the
            endpoint will accept. */}
        {canDelete && (
          <Tooltip label="Delete permanently" openDelay={300}>
            <IconButton
              aria-label={`Delete ${task.title}`}
              icon={<Trash2 size={14} aria-hidden />}
              size="sm"
              variant="ghost"
              color="danger"
              isDisabled={isBusy}
              onClick={() => onDelete(task)}
            />
          </Tooltip>
        )}
      </Flex>
    </Flex>
  )
}
