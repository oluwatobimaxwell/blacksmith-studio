import { useMemo } from 'react'
import { ChevronDown } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { ActionMenu, LabelChip, useToast } from '@blacksmith/ui-kit'
import type { ProjectMembership, Task } from '@blacksmith/api'
import { useProjectMembers } from '@/api/hooks/project-members'
import { useAssignTask } from '@/api/hooks/tasks'
import { assigneeMenuItems, isYours } from '@/shared/utils'
import { AssigneeChip } from './assignee-chip'
import { AssigneeLabelText } from './assignee-label-text'
import { AssigneeLeading } from './assignee-leading'

interface AssigneePickerProps {
  task: Task
  projectId: string
  currentUserId: number | null
  /** Read-only mode collapses back to the plain chip — no menu. Used
   *  by anonymous / non-member views if we ever surface the task
   *  detail there, and by any state where reassigning shouldn't be
   *  offered. */
  isReadOnly?: boolean
}

/**
 * Assignee chip + dropdown of active project members. Selecting a
 * teammate reassigns the task; the `Unassigned` option clears it.
 * The current assignee is marked with a checkmark; the caller's own
 * row is labelled "You" so the picker mirrors the resting chip.
 *
 * Only human members appear — agent-to-agent handoffs stay on the AI
 * tool surface and would clutter the picker with names the apprentice
 * can't naturally mention off-frame.
 */
export function AssigneePicker({ task, projectId, currentUserId, isReadOnly }: AssigneePickerProps) {
  const toast = useToast()
  const members = useProjectMembers(projectId)
  const assign = useAssignTask()

  const trigger = <AssigneeChip task={task} currentUserId={currentUserId} />

  if (isReadOnly) return trigger

  const items = useMemo(
    () =>
      assigneeMenuItems({
        members: (members.data ?? []) as ProjectMembership[],
        value: task.assignee_user,
        currentUserId,
        onSelect: (userId) => onSelect({ userId }),
        isDisabled: assign.isPending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [members.data, task.assignee_user, currentUserId, assign.isPending],
  )

  function onSelect(args: { userId: number | null }) {
    assign.mutate(
      { taskId: task.id, userId: args.userId },
      {
        onError: (error) =>
          toast({
            intent: 'danger',
            title: "Couldn't reassign the task",
            description: error.message,
          }),
      },
    )
  }

  return (
    <ActionMenu
      placement="bottom-start"
      trigger={
        <LabelChip
          size="md"
          leading={<AssigneeLeading task={task} currentUserId={currentUserId} />}
          trailing={
            <Box color="ink.faint" display="inline-flex">
              <ChevronDown size={12} aria-hidden />
            </Box>
          }
          isMuted={!isYours(task, currentUserId)}
        >
          <AssigneeLabelText task={task} currentUserId={currentUserId} />
        </LabelChip>
      }
      items={items}
      listProps={{ minW: '240px' }}
    />
  )
}
