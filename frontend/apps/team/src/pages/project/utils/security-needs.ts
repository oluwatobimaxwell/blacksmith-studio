import pluralize from 'pluralize'
import type { OpenBySeverity } from '@blacksmith/api'
import { formatList } from '@blacksmith/common'
import { threatParts, threatStanding } from '@/shared/utils'
import type { NeedItem } from './need-item'

/** What the project's security asks of the reader: one item while any threat is open, saying how many of each, to the
 *  security center; urgent, and near the top, while any is critical or high. */
export function securityNeeds(open: OpenBySeverity | undefined, securityHref: string): NeedItem[] {
  const standing = threatStanding(open)
  if (!open || !standing) return []
  return [
    {
      key: 'security',
      kind: standing.tone === 'danger' ? 'security' : 'security_minor',
      code: 'Security',
      title: `${pluralize('threat', standing.count, true)} open`,
      why: `${formatList(threatParts(open))} since the last scan.`,
      action: 'Review',
      href: securityHref,
    },
  ]
}
