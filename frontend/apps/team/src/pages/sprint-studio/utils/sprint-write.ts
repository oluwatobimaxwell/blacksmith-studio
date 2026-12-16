import type { DocumentWrite } from '@blacksmith/common/document-editor'
import type { DomainEnum, TaskPriorityEnum } from '@blacksmith/api'

/** Where on the page a write lands: the title and what sits under it, or a section. */
export type SprintWriteSection = 'heading' | 'goal' | 'brief' | 'tasks'

/** When it was written and for which editor, from the document's own write. */
type WriteBase = Omit<DocumentWrite<SprintWriteSection>, 'tool'>

/** A task in the plan as the agent wrote it: each part left out keeps what the task has. */
interface PlanTaskParts {
  /** A task's id, or the key the agent gave a task it wrote. */
  key: string
  title?: string
  description?: string
  priority?: TaskPriorityEnum
  domain?: DomainEnum
  /** null takes it off whoever had it; left out keeps them. */
  assignee_user_id?: number | null
  depends_on?: string[]
  /** The key of the task it comes after, or `start`. */
  after?: string
}

/** A change to the plan as one of the agent's tools wrote it; with no key, a task tool saved another task instead. */
export type SprintWrite = WriteBase &
  (
    | { tool: 'update_sprint'; name?: string; start_date?: string; end_date?: string; goal?: string; brief?: string }
    | ({ tool: 'add_task' } & PlanTaskParts)
    | ({ tool: 'update_task' } & Partial<PlanTaskParts>)
    | { tool: 'remove_task'; key?: string }
  )

export type SprintWriteTool = SprintWrite['tool']
