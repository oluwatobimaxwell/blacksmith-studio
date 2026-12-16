import { Box } from '@chakra-ui/react'
import { UserRound } from 'lucide-react'
import type { Task } from '@blacksmith/api'
import { Avatar } from '@blacksmith/ui-kit'
import { isYours } from '@/shared/utils'

interface AssigneeLeadingProps {
  task: Task
  currentUserId: number | null
}

/** The face at the front of the assignee chip, in the accent when it is the viewer's own, or an empty person. */
export function AssigneeLeading({ task, currentUserId }: AssigneeLeadingProps) {
  if (!task.is_assigned) {
    return (
      <Box display="inline-flex" alignItems="center" color="ink.faint">
        <UserRound size={13} aria-hidden />
      </Box>
    )
  }
  const yours = isYours(task, currentUserId)
  return (
    <Avatar
      size="xs"
      name={task.assignee?.name ?? ''}
      src={task.assignee?.avatar_url || undefined}
      bg={yours ? 'accent.soft' : 'surface.canvas'}
      color={yours ? 'accent.text' : 'ink.muted'}
    />
  )
}
