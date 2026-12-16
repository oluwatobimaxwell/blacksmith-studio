import { Skeleton } from '@blacksmith/ui-kit'
import { useTaskDetail } from '../../queries/tasks'
import { TaskPreviewBody } from './task-preview-body'

/** A preview's brief for a task known by its id, read once the preview opens. */
export function TaskByIdPreviewBody({ taskId }: { taskId: string }) {
  const task = useTaskDetail({ taskId }).data
  return task ? <TaskPreviewBody task={task} /> : <Skeleton h="60px" borderRadius="md" />
}
