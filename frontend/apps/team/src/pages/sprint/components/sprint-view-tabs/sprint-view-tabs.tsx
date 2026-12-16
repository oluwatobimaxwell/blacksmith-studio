import { ViewTabs } from '@/shared/components/view-tabs'
import type { SprintViewMode } from '../../hooks'
import { sprintViewTabs } from '../../utils'

interface SprintViewTabsProps {
  active: SprintViewMode
  onChange: (next: SprintViewMode) => void
  /** How many tasks the board draws, shown on the Tasks tab. */
  taskCount: number
}

/**
 * The page's top-level switch: the tasks, or the dashboard, as plain tabs running the page's width, the same as the
 * studio's. Whether the tasks show as a board or a list is switched inside the Tasks tab.
 *
 * Presentation-only. `useSprintView` owns which one is active and the remembering that survives a reload.
 */
export function SprintViewTabs({ active, onChange, taskCount }: SprintViewTabsProps) {
  return <ViewTabs tabs={sprintViewTabs(taskCount)} value={active} onChange={onChange} ariaLabel="Sprint view" />
}
