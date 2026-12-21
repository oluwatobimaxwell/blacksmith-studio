import type { RouteTab } from '@blacksmith/common/route-tabs'
import { FIX_TAB_ICONS, type ThreatView } from '@/features/security'

/** The threats lists, To fix, Fixed and Muted, as the page's tabs, each with how many it holds, and the one shown. */
export function threatTabs(views: readonly ThreatView<string>[]): { tabs: RouteTab[]; active?: string } {
  return {
    tabs: views.map((view) => ({ label: `${view.label} ${view.meta}`, icon: FIX_TAB_ICONS[view.tab], href: view.to })),
    active: views.find((view) => view.isActive)?.to,
  }
}
