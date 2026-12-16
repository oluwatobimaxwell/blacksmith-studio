import { deploymentsBranchesRetrieveOptions, useApiQuery } from '@blacksmith/api'

/** What the signed-in person may do with a branch's feature environment: deploy it, if they own work on it or manage
 *  the project. */
export function useBranchAccess(projectId: string, branch: string) {
  return useApiQuery({
    ...deploymentsBranchesRetrieveOptions({ path: { project_id: projectId }, query: { branch } }),
    enabled: !!projectId && !!branch,
  })
}
