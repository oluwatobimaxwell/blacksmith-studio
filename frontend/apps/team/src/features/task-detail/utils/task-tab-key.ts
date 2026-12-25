import type { TaskFocus } from '../hooks/use-task-page-state'

/** The ticket's tabs, in the order the switcher shows them. */
export const TASK_TABS = ['comments', 'tests', 'activity', 'lifecycle', 'views'] as const
export type TaskTabKey = (typeof TASK_TABS)[number]

/** The tab the URL's focus opens: a tab the ticket has, else Comments. Lifecycle is a tab only on Flow. */
export function taskTabKey(focus: TaskFocus, isFlow: boolean): TaskTabKey {
  const tab = TASK_TABS.find((key) => key === focus)
  return tab && (isFlow || tab !== 'lifecycle') ? tab : 'comments'
}
