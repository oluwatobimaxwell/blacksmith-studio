import pluralize from 'pluralize'
import type { MyTasksState } from '../../../queries/tasks'

/** How many tasks the list holds, in words, under the page's title: "3 open tasks". Empty while it loads, rather than
 *  a count that is about to change. */
export function myTasksSummary(state: MyTasksState, total: number, isLoading: boolean): string {
  if (isLoading) return ''
  return `${total} ${state === 'open' ? 'open' : 'finished'} ${pluralize('task', total)}`
}
