import type { Sprint } from '@blacksmith/api'
import { TASK_STATUS_META } from '../../../utils'
import { OPEN_STATUSES } from './open-statuses'
import { sprintLine } from './row-lines'

export interface FilterOption {
  /** Empty for the choice that filters nothing. */
  value: string
  /** In the menu. */
  label: string
  /** On the chip, when the menu's words are too long for it. */
  short?: string
}

/** Every sprint, then each of the project's sprints by name. */
export function sprintOptions(sprints: Sprint[]): FilterOption[] {
  return [
    { value: '', label: 'All sprints' },
    ...sprints.map((sprint) => ({ value: sprint.id, label: sprintLine(sprint) ?? sprint.name, short: sprint.name })),
  ]
}

/** Any status, then each status open work can be in. */
export function statusOptions(): FilterOption[] {
  return [
    { value: '', label: 'Any status' },
    ...OPEN_STATUSES.map((status) => ({ value: status, label: TASK_STATUS_META[status].label })),
  ]
}
