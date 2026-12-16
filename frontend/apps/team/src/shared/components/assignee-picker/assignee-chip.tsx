import type { Task } from '@blacksmith/api'
import { LabelChip } from '@blacksmith/ui-kit'
import { isYours } from '@/shared/utils'
import { AssigneeLabelText } from './assignee-label-text'
import { AssigneeLeading } from './assignee-leading'

interface AssigneeChipProps {
  task: Task
  currentUserId: number | null
}

/** Who has the task, as a chip that cannot be changed: the read-only path. */
export function AssigneeChip({ task, currentUserId }: AssigneeChipProps) {
  return (
    <LabelChip
      size="md"
      leading={<AssigneeLeading task={task} currentUserId={currentUserId} />}
      isMuted={!isYours(task, currentUserId)}
    >
      <AssigneeLabelText task={task} currentUserId={currentUserId} />
    </LabelChip>
  )
}
