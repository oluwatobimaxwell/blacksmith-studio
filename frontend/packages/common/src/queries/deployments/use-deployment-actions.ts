import {
  deploymentsDeploymentsRetrieveQueryKey,
  deploymentsDeploymentsStopCreateMutation,
  deploymentsEnvironmentsDeployCreateMutation,
  useApiMutation,
} from '@blacksmith/api'
import { deploymentQueryKeys } from './deployment-query-keys'

/** Deploy an environment's branch now. */
export function useDeployEnvironment(projectId: string, environmentId: string) {
  return useApiMutation({
    ...deploymentsEnvironmentsDeployCreateMutation(),
    invalidateKeys: deploymentQueryKeys(projectId, environmentId),
  })
}

/** Stop a running deploy: it ends at once, and its server is told to stop it. */
export function useStopDeployment(projectId: string, environmentId: string, deploymentId: string) {
  return useApiMutation({
    ...deploymentsDeploymentsStopCreateMutation(),
    invalidateKeys: [
      ...deploymentQueryKeys(projectId, environmentId),
      deploymentsDeploymentsRetrieveQueryKey({ path: { project_id: projectId, deployment_id: deploymentId } }),
    ],
  })
}
