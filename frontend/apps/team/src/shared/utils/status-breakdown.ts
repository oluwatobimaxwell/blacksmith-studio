import type { SprintTaskCounts } from '@blacksmith/api'

export interface StatusShare {
  id: 'todo' | 'in_progress' | 'in_review' | 'testing' | 'blocked' | 'done'
  label: string
  value: number
  /** Its colour token, the same on every chart of the sprint. */
  color: string
}

/** The sprint's tasks by where they stand, folded into the six stages a team reads a board in. Cancelled work is out
 *  of scope and left out. */
export function statusBreakdown(counts: SprintTaskCounts): StatusShare[] {
  return [
    { id: 'todo', label: 'To do', value: counts.todo + counts.draft, color: 'ink.faint' },
    { id: 'in_progress', label: 'In progress', value: counts.in_progress, color: 'blue.400' },
    { id: 'in_review', label: 'In review', value: counts.in_review, color: 'warning' },
    {
      id: 'testing',
      label: 'Testing',
      value: counts.qa + counts.design_review + counts.walkthrough,
      color: 'purple.400',
    },
    { id: 'blocked', label: 'Blocked', value: counts.blocked, color: 'danger' },
    { id: 'done', label: 'Done', value: counts.completed, color: 'success' },
  ]
}
