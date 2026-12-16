import type { DeployTarget } from '@blacksmith/api'
import type { InnerSidebarHint } from '@/shared/components/studio-frame'

/** What the open environment's page has going on, as its sidebar row says it: on Deployments, a deploy under way or
 *  the newest one failed; on Overview, a change waiting to go out. None on a page with nothing to say. */
export function sectionHint(
  segment: string,
  environment: Pick<DeployTarget, 'latest' | 'needs_redeploy'>,
): InnerSidebarHint | null {
  if (segment === 'deployments' && environment.latest?.state === 'running')
    return { label: 'Deploying', dot: 'working', pulse: true }
  if (segment === 'deployments' && environment.latest?.state === 'failed') return { label: 'Failed', dot: 'danger' }
  if (segment === 'overview' && environment.needs_redeploy) return { label: 'Redeploy', dot: 'warning' }
  return null
}
