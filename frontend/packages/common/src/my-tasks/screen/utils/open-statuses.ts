import type { MyTaskStatus } from '../../../queries/tasks'

/** The statuses open work can be in, in the order the filter offers them. */
export const OPEN_STATUSES: readonly MyTaskStatus[] = [
  'in_progress',
  'walkthrough',
  'qa',
  'design_review',
  'in_review',
  'blocked',
  'todo',
]
