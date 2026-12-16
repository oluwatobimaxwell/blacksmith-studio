import pluralize from 'pluralize'
import type { OpenBySeverity } from '@blacksmith/api'
import { formatList } from '@blacksmith/common'
import type { HeadlinePart } from '@/shared/components/headline-parts'
import { threatParts, threatStanding } from '@/shared/utils'

/** The project's open security threats as one chip of its headline: the critical and high in red, else the medium and
 *  low in amber; none with nothing open. */
export function securityHeadline(threats: OpenBySeverity | undefined): HeadlinePart | null {
  const standing = threatStanding(threats)
  if (!threats || !standing) return null
  const shown = standing.tone === 'danger' ? (['critical', 'high'] as const) : (['medium', 'low'] as const)
  const count = shown.reduce((sum, severity) => sum + threats[severity], 0)
  return {
    key: 'security',
    text: `${formatList(threatParts(threats, shown))} ${pluralize('threat', count)} open`,
    tone: standing.tone,
  }
}
