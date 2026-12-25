import type { TaskStatusEnum } from '@blacksmith/api'
import type { TaskFocus } from '../hooks/use-task-page-state'

/** The ticket's tabs, in the order the switcher shows them. */
export const TASK_TABS = ['comments', 'tests', 'activity', 'views'] as const
export type TaskTabKey = (typeof TASK_TABS)[number]

/** Where a Flow ticket's test cases matter: from Test on. */
const TESTED_ON_FLOW: readonly TaskStatusEnum[] = ['test', 'deploy', 'done', 'maintain']

interface TabFacts {
  isFlow: boolean
  status: TaskStatusEnum
  tests: number
  views: number
}

/** The tabs a ticket shows. A sprint ticket has them all. A Flow ticket keeps to what it has: Tests from Test on or
 *  once a case is written, Views once a design is attached. */
export function shownTaskTabs({ isFlow, status, tests, views }: TabFacts): TaskTabKey[] {
  if (!isFlow) return [...TASK_TABS]
  return TASK_TABS.filter((tab) => {
    if (tab === 'tests') return tests > 0 || TESTED_ON_FLOW.includes(status)
    if (tab === 'views') return views > 0
    return true
  })
}

/** The focus an address names, with Lifecycle, now part of Activity, read as Activity. */
export function focusOf(raw: string | null): string | null {
  return raw === 'lifecycle' ? 'activity' : raw
}

/** The tab the address's focus opens: one the ticket shows, else Comments. */
export function taskTabKey(focus: TaskFocus, shown: readonly TaskTabKey[]): TaskTabKey {
  return shown.find((tab) => tab === focus) ?? 'comments'
}
