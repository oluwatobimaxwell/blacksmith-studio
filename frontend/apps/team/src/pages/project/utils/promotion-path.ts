import type { DeployTarget } from '@blacksmith/api'
import type { VerdictTone } from './sprint-verdict'

/** Where each kind stands on the road to users: staging before production, anything else after. */
const PATH_ORDER: Record<string, number> = { staging: 0, production: 1 }

/** The environments in the order code is promoted through them. */
export function promotionPath(environments: DeployTarget[]): DeployTarget[] {
  return [...environments].sort((a, b) => (PATH_ORDER[a.kind] ?? 2) - (PATH_ORDER[b.kind] ?? 2))
}

/** How the next environment on the path stands against the one before: serving the same commit, behind it, or nothing
 *  to compare yet. */
export function promotionLink(from: DeployTarget, to: DeployTarget): { label: string; tone?: VerdictTone } {
  if (!from.live || !to.live) return { label: 'Nothing to compare' }
  if (from.live.commit_sha === to.live.commit_sha) return { label: 'In step', tone: 'success' }
  return from.live.created_at > to.live.created_at
    ? { label: `${to.name} is behind`, tone: 'warning' }
    : { label: `${to.name} is ahead`, tone: 'warning' }
}
