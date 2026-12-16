import { formatList } from '@blacksmith/common'
import type { TaskWrite } from './task-write'

/** The parts of the task a write changed, as a sentence names them. */
function taskParts(write: TaskWrite): string[] {
  const details = write.priority !== undefined || write.domain !== undefined || write.assignee_user_id !== undefined
  return [
    write.title !== undefined && 'the title',
    details && 'the details',
    write.description !== undefined && 'the description',
    write.depends_on !== undefined && 'what it waits on',
  ].filter((part): part is string => !!part)
}

/** What the agent wrote, in a line on its card. */
export function taskWriteLine(write: TaskWrite): string {
  const parts = taskParts(write)
  if (parts.length === 0) return 'Updated the task'
  if (parts.length === 1 && write.title !== undefined) return `Wrote the title: ${write.title}`
  return `Wrote ${formatList(parts)}`
}
