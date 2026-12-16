import type { ReactNode } from 'react'
import type { PopoverProps } from '@blacksmith/ui-kit'
import { HoverPreview } from '../../hover-preview'
import { TASK_PREVIEW_DELAY } from './task-preview-delay'
import type { TaskRunRow } from '../use-task-runs'
import { TaskPreviewBody } from './task-preview-body'
import { TaskPreviewHeader } from './task-preview-header'

interface Props {
  row: TaskRunRow
  children: ReactNode
  placement?: PopoverProps['placement']
}

/** Resting on a task shows what it asks for before it is opened: its
 *  title, code and status, the work on it while a teammate has it, and
 *  its brief. A locked task keeps its brief back, as its page does. */
export function TaskHoverPreview({ row, children, placement }: Props) {
  return (
    <HoverPreview
      placement={placement}
      openDelay={TASK_PREVIEW_DELAY}
      header={<TaskPreviewHeader row={row} />}
      body={<TaskPreviewBody task={row.task} />}
    >
      {children}
    </HoverPreview>
  )
}
