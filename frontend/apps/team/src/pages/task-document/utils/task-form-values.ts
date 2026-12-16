import type { DomainEnum, TaskPriorityEnum } from '@blacksmith/api'

/** The task as its document holds it while it is written. */
export interface TaskFormValues {
  title: string
  description: string
  priority: TaskPriorityEnum
  domain: DomainEnum
  /** The project member accountable for it; null leaves it unassigned. */
  assigneeUserId: number | null
  /** Whether it goes through design review: true, false, or null to follow its kind of work. */
  needsDesignReview: boolean | null
  /** The ids of the tasks on its sprint that have to be done first. */
  waitsOn: string[]
}
