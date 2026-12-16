import { Skeleton } from '@blacksmith/ui-kit'
import { useTaskDetail } from '../../queries/tasks'
import { useTaskRunRow } from '../use-task-run-row'
import { TaskPreviewHeader } from './task-preview-header'

/** A preview's top for a task known by its id, read once the preview opens. */
export function TaskByIdPreviewHeader({ taskId }: { taskId: string }) {
  const row = useTaskRunRow(useTaskDetail({ taskId }).data)
  return row ? <TaskPreviewHeader row={row} /> : <Skeleton h="44px" borderRadius="md" />
}
