import { Box } from '@chakra-ui/react'
import type { TaskStatusEnum } from '@blacksmith/api'
import { TASK_STATUS_META } from '../utils/task-meta'
import { TASK_STATUS_ICONS } from './task-status-icons'

interface TaskStatusIconProps {
  status: TaskStatusEnum
  size?: number
}

/** The status's shape in the status's colour. Decorative: the label
 *  beside it is what a screen reader hears. */
export function TaskStatusIcon({ status, size = 14 }: TaskStatusIconProps) {
  const Icon = TASK_STATUS_ICONS[status] ?? TASK_STATUS_ICONS.todo
  const color = TASK_STATUS_META[status]?.dotColor ?? 'border'

  return (
    <Box as="span" display="inline-flex" color={color} flexShrink={0} aria-hidden data-status-icon={status}>
      <Icon size={size} strokeWidth={2} />
    </Box>
  )
}
