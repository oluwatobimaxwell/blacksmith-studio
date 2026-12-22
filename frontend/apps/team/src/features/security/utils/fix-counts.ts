import type { ByStatus } from '@blacksmith/api'
import { fixGroups } from './fix-groups'
import type { SecurityFinding } from './security-finding'

/** How many each threats tab holds, as its list shows them: To fix counts the fixes, findings fixed by one upgrade
 *  together, once the open findings are read; Fixed and Muted, read only when opened, keep the scan's counts. */
export function fixCounts(byStatus: ByStatus, openFindings: readonly SecurityFinding[]): ByStatus {
  if (openFindings.length === 0) return byStatus
  return { ...byStatus, open: fixGroups(openFindings).length }
}
