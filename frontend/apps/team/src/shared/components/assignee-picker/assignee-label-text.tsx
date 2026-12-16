import type { Task } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { assigneeLabel, isYours } from '@/shared/utils'

interface AssigneeLabelTextProps {
  task: Task
  currentUserId: number | null
}

/** Who has the task, by name, "You" in the accent, or "Unassigned". */
export function AssigneeLabelText({ task, currentUserId }: AssigneeLabelTextProps) {
  const yours = isYours(task, currentUserId)
  return (
    <Text as="span" maxW="140px" noOfLines={1} color={yours ? 'accent.text' : 'ink'} fontWeight={yours ? 600 : 500}>
      {assigneeLabel({ isAssigned: task.is_assigned, isYours: yours, name: task.assignee?.name })}
    </Text>
  )
}
