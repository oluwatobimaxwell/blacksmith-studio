import type { TaskLink } from '@blacksmith/api'

/** The tasks among `others` whose ids are listed, in the sprint's order. */
export function linkedTasks(others: TaskLink[], ids: string[]): TaskLink[] {
  return others.filter((other) => ids.includes(other.id))
}
