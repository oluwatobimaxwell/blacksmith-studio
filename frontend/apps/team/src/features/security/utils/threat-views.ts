import type { ByStatus } from '@blacksmith/api'
import { FIX_TABS, type FixTab } from './fix-tabs'

/** One list of threats: `to` shows it, an address on the Security page or a call where it shows in place. */
export interface ThreatView<To = string> {
  tab: FixTab
  label: string
  to: To
  /** How many findings it holds, beside its name on hover. */
  meta: string
  isActive: boolean
}

/** The threats list's tabs, To fix, Fixed and Muted, each a row that opens it, the one shown marked. */
export function threatViews<To>(byStatus: ByStatus, shown: FixTab | null, toOf: (tab: FixTab) => To): ThreatView<To>[] {
  return FIX_TABS.map((each) => ({
    tab: each.value,
    label: each.label,
    to: toOf(each.value),
    meta: String(byStatus[each.value]),
    isActive: each.value === shown,
  }))
}
