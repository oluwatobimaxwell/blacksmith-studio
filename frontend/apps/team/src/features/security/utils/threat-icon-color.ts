import type { FixGroup } from './fix-groups'
import type { FixTab } from './fix-tabs'
import { SEVERITY_LOOK } from './severity-look'

/** The colour a threat's mark is in: how bad it is while it is to fix, grey once fixed or muted. */
export function threatIconColor(group: Pick<FixGroup, 'severity'>, tab: FixTab): string {
  return tab === 'open' ? SEVERITY_LOOK[group.severity].color : 'ink.faint'
}
