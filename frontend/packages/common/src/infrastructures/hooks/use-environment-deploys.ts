import { useTargetDeployments } from '../../queries/deployments'
import { environmentDeploysHref } from '../utils/environment-deploy-hrefs'
import { useOpenEnvironment } from './use-open-environment'

const NONE: never[] = []

/** The environment the address opens and its deploys, those it serves now, and where its deploys open: what its
 *  Overview, Deployments, Logs and deploy pages all read. */
export function useEnvironmentDeploys() {
  const { section, environment, itemId, isMissing } = useOpenEnvironment()
  const listing = useTargetDeployments(section.projectId, environment?.id ?? '')
  const environmentHref = section.hrefs.environment(environment?.id ?? '')
  return {
    section,
    environment,
    /** The deploy named under it, on a deploy's page. */
    itemId,
    name: environment?.name ?? '',
    isMissing,
    isLoading: section.isLoading || listing.isPending,
    isListing: listing.isPending,
    deployments: listing.data?.deployments ?? NONE,
    liveIds: listing.data?.live ?? NONE,
    environmentHref,
    deploysHref: environmentDeploysHref(environmentHref),
    deploymentHref: (id: string) => environmentDeploysHref(environmentHref, id),
  }
}

export type EnvironmentDeploysModel = ReturnType<typeof useEnvironmentDeploys>
