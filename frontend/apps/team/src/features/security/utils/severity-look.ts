import type { FindingSeverity } from './security-finding'

/** How each severity is drawn, worst first: its name and the colour token of its bar, its point on the radar and its
 *  tile in the fix plan, a ramp from red to grey so the four read apart. */
export const SEVERITY_LOOK: Record<FindingSeverity, { label: string; color: string }> = {
  critical: { label: 'Critical', color: 'danger' },
  high: { label: 'High', color: 'ember.500' },
  medium: { label: 'Medium', color: 'warning' },
  low: { label: 'Low', color: 'ink.faint' },
}

export const SEVERITIES = Object.keys(SEVERITY_LOOK) as FindingSeverity[]

/** How bad a severity is, the worst 0: for ordering threats worst first. */
export function severityRank(severity: FindingSeverity): number {
  return SEVERITIES.indexOf(severity)
}

/** The worse of two severities. */
export function worseOf(a: FindingSeverity | null, b: FindingSeverity): FindingSeverity {
  return a && severityRank(a) <= severityRank(b) ? a : b
}
