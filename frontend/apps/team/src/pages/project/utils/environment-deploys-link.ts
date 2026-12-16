import type { DeployTarget } from '@blacksmith/api'
import { environmentDeploysHref, environmentHref } from '@blacksmith/common/infrastructures'

/** An environment's Deployments in Infrastructures, or one of its deploys given its id. */
export function environmentDeploysLink(
  infrastructuresHref: string,
  environment: Pick<DeployTarget, 'id'>,
  deploymentId?: string,
): string {
  return environmentDeploysHref(environmentHref(infrastructuresHref, environment.id), deploymentId)
}
