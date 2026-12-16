import type { DeployTarget, OpenBySeverity } from '@blacksmith/api'
import { environmentCost } from './environment-cost'
import type { NeedItem } from './need-item'
import { securityCost } from './security-cost'
import type { SprintVerdict, VerdictTone } from './sprint-verdict'

/** The project's health in one figure, out of 100, the colour it stands in, and a word for it. */
export interface ProjectHealth {
  score: number
  tone: VerdictTone
  label: string
}

/** What a blocked task costs the score, and the most a sprint behind costs it. */
const BLOCKED_COST = 8
const VERDICT_COST: Record<VerdictTone, number> = { success: 0, warning: 15, danger: 30 }

/**
 * How the project stands, as one figure: 100 less what its trouble costs. Each environment costs what its state does
 * (environmentCost), production most, whether or not anyone is asked to act on it; then each blocked task, a
 * sprint at risk or behind, and the security threats open (securityCost). Healthy from 80, needing attention from 50, critical below.
 */
export function projectHealth(
  needs: NeedItem[],
  verdict: SprintVerdict | null,
  environments: DeployTarget[],
  threats?: OpenBySeverity,
): ProjectHealth {
  const cost =
    environments.reduce((sum, environment) => sum + environmentCost(environment), 0) +
    needs.filter((need) => need.kind === 'blocked').length * BLOCKED_COST +
    (verdict ? VERDICT_COST[verdict.tone] : 0) +
    securityCost(threats)
  const score = Math.max(0, Math.min(100, Math.round(100 - cost)))
  if (score >= 80) return { score, tone: 'success', label: 'Healthy' }
  if (score >= 50) return { score, tone: 'warning', label: 'Needs attention' }
  return { score, tone: 'danger', label: 'Critical' }
}
