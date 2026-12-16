import { formatRelativeTime } from '@blacksmith/common/utils'
import { FINDING_KINDS } from './finding-kinds'
import type { FixGroup } from './fix-groups'
import type { FixTab } from './fix-tabs'

/** The change a fix makes, in a few words: `1.1.16 → 1.1.21`, what to do about anything else, or when it was done. */
export function fixChangeText(group: FixGroup, tab: FixTab): string {
  const fixedAt = group.findings[0]?.fixedAt
  if (tab === 'fixed' && fixedAt) return `Fixed ${formatRelativeTime(fixedAt)}`
  if (group.kind !== 'dependency') return FINDING_KINDS[group.kind].change
  return `${group.version} → ${group.target ?? 'no fix released yet'}`
}
