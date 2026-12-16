import { memo } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Task } from '@blacksmith/api'
import { TaskPreview } from '@blacksmith/common/task-runs'
import { BOARD_SETTLE } from '../../../utils'
import { TaskCard } from './task-card'

interface SortableTaskCardProps {
  task: Task
  currentUserId: number | null
  onClick?: (task: Task) => void
}

/**
 * Thin wrapper that plugs a `TaskCard` into `@dnd-kit/sortable`.
 * The whole card is the drag handle — drag from anywhere on the
 * card body — but the pointer sensor's activation distance keeps
 * a click-to-open from triggering a drag.
 */
export const SortableTaskCard = memo(function SortableTaskCard({
  task,
  currentUserId,
  onClick,
}: SortableTaskCardProps) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: task.id,
    transition: BOARD_SETTLE,
  })

  return (
    <TaskPreview task={task} placement="right-start">
      <TaskCard
        ref={setNodeRef}
        task={task}
        currentUserId={currentUserId}
        onClick={onClick}
        isDragging={isDragging}
        dragStyle={{
          transform: CSS.Transform.toString(transform),
          transition,
        }}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </TaskPreview>
  )
})
