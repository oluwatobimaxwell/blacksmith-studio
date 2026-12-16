import { Badge } from '@blacksmith/ui-kit'
import type { SprintStatusEnum } from '@blacksmith/api'
import { SPRINT_STATUS_LOOK } from '@/shared/utils/sprint-status-look'

interface SprintStatusBadgeProps {
  status: SprintStatusEnum
}

/** A sprint's status as a badge. */
export function SprintStatusBadge({ status }: SprintStatusBadgeProps) {
  return (
    <Badge intent={SPRINT_STATUS_LOOK[status].intent} size="sm">
      {SPRINT_STATUS_LOOK[status].label}
    </Badge>
  )
}
