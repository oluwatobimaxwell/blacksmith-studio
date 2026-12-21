import type { PageTab } from '@blacksmith/common/route-tabs'
import type { SprintViewMode } from '../hooks/use-sprint-view'

/** The sprint's two tabs in its page's head, each named by the view it opens: its tasks, with how many the board
 *  draws, and its dashboard. */
export function sprintPageTabs(taskCount: number): (PageTab & { href: SprintViewMode })[] {
  return [
    { label: taskCount ? `Tasks ${taskCount}` : 'Tasks', href: 'tasks' },
    { label: 'Dashboard', href: 'dashboard' },
  ]
}
