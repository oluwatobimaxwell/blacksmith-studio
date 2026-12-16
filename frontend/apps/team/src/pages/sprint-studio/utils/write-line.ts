import { formatList } from '@blacksmith/common'
import type { SprintWrite } from './sprint-write'

type SprintPartsWrite = Extract<SprintWrite, { tool: 'update_sprint' }>

/** The parts of the sprint a write changed, as a sentence names them. */
function sprintParts(write: SprintPartsWrite): string[] {
  return [
    write.name !== undefined && 'the name',
    (write.start_date !== undefined || write.end_date !== undefined) && 'the dates',
    write.goal !== undefined && 'the goal',
    write.brief !== undefined && 'the brief',
  ].filter((part): part is string => !!part)
}

/** What the agent wrote, in a line on its card. */
export function writeLine(write: SprintWrite): string {
  switch (write.tool) {
    case 'update_sprint': {
      const parts = sprintParts(write)
      return parts.length ? `Wrote ${formatList(parts)}` : 'Updated the sprint'
    }
    case 'add_task':
      return write.key ? `Added a task: ${write.title}` : 'Added a task'
    case 'update_task':
      if (!write.key) return 'Updated a task'
      return write.title ? `Rewrote a task: ${write.title}` : 'Rewrote a task'
    case 'remove_task':
      return write.key ? 'Took a task out' : 'Deleted a task'
  }
}
