import { useDeploymentList } from '../../environments/tabs/deployments/hooks/use-deployment-list'
import { useEnvironmentDeploying } from './use-environment-deploying'
import { useEnvironmentDeploys } from './use-environment-deploys'

/** An environment's Deployments: its deploys a day at a time, each branch's for a feature environment, those it serves
 *  read as live; and deploying it, once confirmed, where it deploys at all. */
export function useEnvironmentDeployments() {
  const deploys = useEnvironmentDeploys()
  return {
    name: deploys.name,
    isMissing: deploys.isMissing,
    isLoading: deploys.section.isLoading,
    /** Every deploy to it, newest first. */
    deployments: deploys.deployments,
    list: useDeploymentList({
      deployments: deploys.deployments,
      isLoading: deploys.isListing,
      hrefOf: deploys.deploymentHref,
      liveIds: deploys.liveIds,
    }),
    ...useEnvironmentDeploying(deploys),
  }
}

export type EnvironmentDeploymentsModel = ReturnType<typeof useEnvironmentDeployments>
