import { shortSha } from '@blacksmith/common/previews'
import { useDeploymentView } from '../../environments/tabs/deployment/hooks/use-deployment-view'
import { useEnvironmentDeploys } from './use-environment-deploys'

/** One of an environment's deploys on its own page, under its Deployments. */
export function useEnvironmentDeployment() {
  const {
    section,
    environment,
    itemId: deploymentId,
    isMissing,
    liveIds,
    deploysHref,
    deploymentHref,
  } = useEnvironmentDeploys()
  const view = useDeploymentView({
    projectId: section.projectId,
    deploymentId,
    liveIds,
    canManage: section.canManage,
    webServices: environment?.overrides.web_services ?? section.setup?.web_services,
    hrefOf: deploymentHref,
  })
  return {
    ...view,
    isEnvironmentMissing: isMissing,
    /** Back to its Deployments, then this one by its commit. */
    breadcrumbs: [
      { label: 'Deployments', to: deploysHref },
      { label: shortSha(view.deployment?.commit_sha ?? '') || 'Deploy' },
    ],
  }
}
