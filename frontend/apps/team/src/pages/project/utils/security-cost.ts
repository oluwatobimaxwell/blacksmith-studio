import type { OpenBySeverity } from '@blacksmith/api'

/** What each open threat costs the project's health, by severity: low configuration notes cost nothing. */
const COST = { critical: 10, high: 4, medium: 1, low: 0 }

/** The most open threats can cost, so a long list of findings drags the score down without hiding the rest. */
const MOST = 35

/** What the project's open security threats cost its health score. */
export function securityCost(open: OpenBySeverity | undefined): number {
  if (!open) return 0
  return Math.min(
    MOST,
    open.critical * COST.critical + open.high * COST.high + open.medium * COST.medium + open.low * COST.low,
  )
}
