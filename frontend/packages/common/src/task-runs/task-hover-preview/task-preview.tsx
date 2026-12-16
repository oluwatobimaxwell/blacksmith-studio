import type { ReactNode } from 'react'
import type { PopoverProps } from '@blacksmith/ui-kit'
import { useTaskRunRow } from '../use-task-run-row'
import type { TaskRunRow } from '../use-task-runs'
import { TaskHoverPreview } from './task-hover-preview'

interface Props {
  task: TaskRunRow['task']
  children: ReactNode
  placement?: PopoverProps['placement']
}

/** The task preview for a row that holds the task itself, with the work a teammate has on it found for it. */
export function TaskPreview({ task, children, placement }: Props) {
  return (
    <TaskHoverPreview row={useTaskRunRow(task)} placement={placement}>
      {children}
    </TaskHoverPreview>
  )
}
