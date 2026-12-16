import { UserRound } from 'lucide-react'
import type { ProjectMembership } from '@blacksmith/api'
import { ActionMenu, Avatar, Button } from '@blacksmith/ui-kit'
import { assigneeLabel, assigneeMenuItems, memberOf } from '@/shared/utils'

interface TaskAssigneeMenuProps {
  value: number | null
  onChange: (userId: number | null) => void
  members: ProjectMembership[]
  currentUserId: number | null
  isDisabled?: boolean
}

/** Who a task is for, as a chip with their face, picked from the project's roster. */
export function TaskAssigneeMenu({ value, onChange, members, currentUserId, isDisabled }: TaskAssigneeMenuProps) {
  const member = memberOf(members, value)
  const name = member ? member.user?.name || member.email : undefined
  const label = assigneeLabel({ isAssigned: value !== null, isYours: value !== null && value === currentUserId, name })
  const trigger = (
    <Button
      variant="ghost"
      size="xs"
      color={member ? 'ink' : 'ink.muted'}
      isDisabled={isDisabled}
      leftIcon={
        member ? (
          <Avatar size="2xs" name={name ?? label} src={member.user?.avatar_url || undefined} />
        ) : (
          <UserRound size={13} aria-hidden />
        )
      }
    >
      {label}
    </Button>
  )
  if (isDisabled) return trigger
  return (
    <ActionMenu
      placement="bottom-start"
      trigger={trigger}
      items={assigneeMenuItems({ members, value, currentUserId, onSelect: (userId) => onChange(userId) })}
      listProps={{ minW: '220px' }}
    />
  )
}
