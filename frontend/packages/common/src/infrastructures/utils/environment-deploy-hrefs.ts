import { environmentSectionHref } from './environment-sections'

/** An environment's Deployments, or one of its deploys given its id. */
export function environmentDeploysHref(environmentHref: string, deploymentId?: string): string {
  const deploys = environmentSectionHref(environmentHref, 'deployments')
  return deploymentId ? `${deploys}/${deploymentId}` : deploys
}
