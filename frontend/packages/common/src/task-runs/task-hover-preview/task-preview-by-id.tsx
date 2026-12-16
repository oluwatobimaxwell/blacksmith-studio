import type { ReactNode } from 'react'
import type { PopoverProps } from '@blacksmith/ui-kit'
import { HoverPreview } from '../../hover-preview'
import { TASK_PREVIEW_DELAY } from './task-preview-delay'
import { TaskByIdPreviewBody } from './task-by-id-preview-body'
import { TaskByIdPreviewHeader } from './task-by-id-preview-header'

interface Props {
  taskId: string
  children: ReactNode
  placement?: PopoverProps['placement']
}

/** The task preview for a row that knows only the task's id: the task is read when the preview opens, not before. */
export function TaskPreviewById({ taskId, children, placement }: Props) {
  return (
    <HoverPreview
      placement={placement}
      openDelay={TASK_PREVIEW_DELAY}
      header={<TaskByIdPreviewHeader taskId={taskId} />}
      body={<TaskByIdPreviewBody taskId={taskId} />}
    >
      {children}
    </HoverPreview>
  )
}
