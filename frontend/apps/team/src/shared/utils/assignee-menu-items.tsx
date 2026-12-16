import { Box } from '@chakra-ui/react'
import { Check, UserRound } from 'lucide-react'
import type { ProjectMembership } from '@blacksmith/api'
import type { ActionMenuItem } from '@blacksmith/ui-kit'
import { memberMenuItems } from './member-menu-items'

interface AssigneeMenuItemsArgs {
  /** The project's active roster. */
  members: ProjectMembership[]
  /** Who has it now; null for nobody. */
  value: number | null
  currentUserId: number | null
  /** `label` is how the row named them, for a caller that says what it did. */
  onSelect: (userId: number | null, label: string) => void
  isDisabled?: boolean
}

/** The rows of an assignee menu: everyone on the roster, the viewer as "You", the one who has it ticked, then
 *  "Unassigned". Only people: an agent working a task is put on it elsewhere. */
export function assigneeMenuItems(args: AssigneeMenuItemsArgs): ActionMenuItem[] {
  const { value, onSelect, isDisabled } = args
  return [
    ...memberMenuItems(args),
    {
      icon: (
        <Box display="inline-flex" alignItems="center" color="ink.faint">
          <UserRound size={13} aria-hidden />
        </Box>
      ),
      label: 'Unassigned',
      command: value === null ? <Check size={14} aria-hidden /> : undefined,
      onClick: () => onSelect(null, 'Unassigned'),
      isDisabled: value === null || isDisabled,
    },
  ]
}
