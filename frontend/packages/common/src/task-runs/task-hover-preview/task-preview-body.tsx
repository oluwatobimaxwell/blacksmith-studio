import { Markdown, Text } from '@blacksmith/ui-kit'
import { isHiddenByLock } from '../../utils'
import type { TaskRunRow } from '../use-task-runs'
import { LockedPreviewNote } from './locked-preview-note'

/** A task preview's brief: kept back while the task is locked, as its page does. */
export function TaskPreviewBody({ task }: { task: TaskRunRow['task'] }) {
  if (isHiddenByLock(task)) return <LockedPreviewNote />
  if (task.description) return <Markdown>{task.description}</Markdown>
  return (
    <Text fontSize="12.5px" color="ink.faint">
      No brief yet.
    </Text>
  )
}
