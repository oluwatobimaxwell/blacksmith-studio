import type { DocumentWrite } from '@blacksmith/common/document-editor'
import type { DomainEnum, TaskPriorityEnum } from '@blacksmith/api'

/** Where on the page a write lands: the title and what sits under it, or a section. */
export type TaskWriteSection = 'heading' | 'description' | 'links'

/** The parts of the task `update_task` wrote into the page, each left out when it kept what the page has; none when it
 *  saved another task. */
export type TaskWrite = DocumentWrite<TaskWriteSection> & {
  tool: 'update_task'
  title?: string
  priority?: TaskPriorityEnum
  domain?: DomainEnum
  /** null takes it off whoever had it; left out keeps them. */
  assignee_user_id?: number | null
  description?: string
  /** The ids of the tasks it waits on: the list replaces what is there. */
  depends_on?: string[]
}

export type TaskWriteTool = TaskWrite['tool']
