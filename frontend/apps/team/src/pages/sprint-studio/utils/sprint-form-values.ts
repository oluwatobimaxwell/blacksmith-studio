import type { DomainEnum, TaskPriorityEnum, TaskStatusEnum } from '@blacksmith/api'

/** One task as the plan holds it. `key` names it within the form, so a task can wait on one not saved yet. */
export interface SprintTaskValues {
  key: string
  /** Set once the task is on the sprint. */
  id?: string
  /** Its code and where it stands, once it is on the sprint; shown, never sent. */
  code?: string
  status?: TaskStatusEnum
  title: string
  description: string
  priority: TaskPriorityEnum
  /** The kind of work it is: frontend, backend and the like. */
  domain: DomainEnum
  /** The project member accountable for it; null for nobody. */
  assigneeUserId: number | null
  /** The keys of the tasks it waits on. */
  dependsOn: string[]
}

export interface SprintFormValues {
  name: string
  startDate: string
  endDate: string
  goal: string
  brief: string
  tasks: SprintTaskValues[]
}
