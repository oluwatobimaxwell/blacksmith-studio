import type { OpenBySeverity } from '@blacksmith/api'

/** How many security threats are open, all of them, and how loudly to say so: red while any is critical or high,
 *  amber when only medium or low remain. Null with none open. */
export function threatStanding(open: OpenBySeverity | undefined): { count: number; tone: 'danger' | 'warning' } | null {
  const count = open ? open.critical + open.high + open.medium + open.low : 0
  if (!open || count === 0) return null
  return { count, tone: open.critical + open.high > 0 ? 'danger' : 'warning' }
}
