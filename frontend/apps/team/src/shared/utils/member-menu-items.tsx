import { Check } from 'lucide-react'
import type { ProjectMembership } from '@blacksmith/api'
import { Avatar, Text, type ActionMenuItem } from '@blacksmith/ui-kit'

interface MemberMenuItemsArgs {
  /** The project's active roster. */
  members: ProjectMembership[]
  /** Who is picked now; null for nobody. */
  value: number | null
  currentUserId: number | null
  /** `label` is how the row named them, for a caller that says what it did. */
  onSelect: (userId: number, label: string) => void
  isDisabled?: boolean
}

/** One row per person on the roster with their discipline beside them: the viewer as "You", the one picked now ticked.
 *  Only people. */
export function memberMenuItems({
  members,
  value,
  currentUserId,
  onSelect,
  isDisabled,
}: MemberMenuItemsArgs): ActionMenuItem[] {
  return members.flatMap((membership) => {
    const person = membership.user
    if (!person) return []
    const name = person.name || membership.email
    const label = person.id === currentUserId ? 'You' : name
    const isCurrent = person.id === value
    return [
      {
        icon: <Avatar size="xs" name={name} src={person.avatar_url || undefined} />,
        label: (
          <>
            {label}
            {membership.discipline_label && (
              <Text as="span" variant="muted" fontSize="xs" ml="xs">
                {membership.discipline_label}
              </Text>
            )}
          </>
        ),
        command: isCurrent ? <Check size={14} aria-hidden /> : undefined,
        onClick: () => onSelect(person.id, label),
        isDisabled: isCurrent || isDisabled,
      },
    ]
  })
}
