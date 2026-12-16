import { fixChangeText } from './fix-change-text'
import type { FixGroup } from './fix-groups'
import type { FixTab } from './fix-tabs'
import { SEVERITIES, SEVERITY_LOOK } from './severity-look'
import type { FindingSeverity } from './security-finding'

/** One fix in a list: `to` opens it, an address on the Security page or a call where it opens in place. */
export interface ThreatRow<To = string> {
  group: FixGroup
  to: To
  /** The change it makes and where, shown beside the row on hover. */
  meta: string
  isActive: boolean
}

export interface ThreatSection<To = string> {
  severity: FindingSeverity
  title: string
  rows: ThreatRow<To>[]
}

/** The fixes of a tab by how bad, worst first, each a row that opens it, the open one marked; a severity with none is
 *  left out. */
export function threatSections<To>(
  groups: readonly FixGroup[],
  tab: FixTab,
  opened: string,
  toOf: (group: FixGroup) => To,
): ThreatSection<To>[] {
  return SEVERITIES.map((severity) => ({
    severity,
    title: SEVERITY_LOOK[severity].label,
    rows: groups
      .filter((group) => group.severity === severity)
      .map((group) => ({
        group,
        to: toOf(group),
        meta: [fixChangeText(group, tab), group.where].filter(Boolean).join(' · '),
        isActive: group.key === opened,
      })),
  })).filter((section) => section.rows.length > 0)
}
