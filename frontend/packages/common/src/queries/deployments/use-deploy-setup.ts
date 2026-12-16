import { deploymentsSetupRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** How the project deploys to its workspace's servers, and the servers it can pick. */
export function useDeploySetup(projectId: string | undefined) {
  return useApiQuery({
    ...deploymentsSetupRetrieveOptions({ path: { project_id: projectId ?? '' } }),
    enabled: !!projectId,
  })
}
