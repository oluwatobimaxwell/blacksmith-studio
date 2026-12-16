import type { SprintWriteSection, SprintWriteTool } from './sprint-write'

interface WriteToolCopy {
  section: SprintWriteSection
  /** On its card while the agent is writing it. */
  working: string
}

/** The agent's writing tools: where each lands on the page, and what its card says while it writes. */
export const WRITE_TOOLS: Record<SprintWriteTool, WriteToolCopy> = {
  update_sprint: { section: 'heading', working: 'Writing the sprint' },
  add_task: { section: 'tasks', working: 'Adding a task' },
  update_task: { section: 'tasks', working: 'Writing a task' },
  remove_task: { section: 'tasks', working: 'Taking a task out' },
}
