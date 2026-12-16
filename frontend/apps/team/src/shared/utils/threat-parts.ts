import type { OpenBySeverity } from '@blacksmith/api'

const SEVERITIES = ['critical', 'high', 'medium', 'low'] as const

/** The open threats as words, worst first, leaving out a severity with none: `1 critical`, `8 high`. Only the
 *  severities asked for, when some are. */
export function threatParts(open: OpenBySeverity, only: readonly (keyof OpenBySeverity)[] = SEVERITIES): string[] {
  return SEVERITIES.filter((severity) => only.includes(severity) && open[severity] > 0).map(
    (severity) => `${open[severity]} ${severity}`,
  )
}
