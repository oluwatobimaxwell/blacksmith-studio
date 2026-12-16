import type { DocumentWriteToolCopy } from '@blacksmith/common/document-editor'
import type { TaskWriteTool } from './task-write'

/** The agent's task writing tool: where it starts on the page, and what its card says while it writes. */
export const TASK_WRITE_TOOLS: Record<TaskWriteTool, DocumentWriteToolCopy> = {
  update_task: { section: 'heading', working: 'Writing the task' },
}
