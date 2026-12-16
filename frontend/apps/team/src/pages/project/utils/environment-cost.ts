import type { DeployTarget } from '@blacksmith/api'
import { servedStatus } from '@blacksmith/common/environments'

/** What an environment's state costs the project's health on production, the one its users see; any other costs half. */
const STATE_COST: Partial<Record<string, number>> = {
  down: 30,
  failed: 30,
  unhealthy: 30,
  not_deployed: 20,
  degraded: 16,
  unavailable: 16,
}
/** A change waiting to go out costs a little wherever it waits. */
const REDEPLOY_COST = 4

/** What an environment costs the project's health, from how what it serves stands: nothing while it is live, most while
 *  it serves nothing or is down, less while not all of it runs, half of that off production; and a little more while a
 *  change waits for a redeploy. Feature environments cost nothing: a branch's is its own business. */
export function environmentCost(
  environment: Pick<DeployTarget, 'kind' | 'latest' | 'live' | 'runtime' | 'needs_redeploy'>,
): number {
  if (environment.kind === 'feature') return 0
  const state = STATE_COST[servedStatus(environment).key] ?? 0
  return (environment.kind === 'production' ? state : state / 2) + (environment.needs_redeploy ? REDEPLOY_COST : 0)
}
