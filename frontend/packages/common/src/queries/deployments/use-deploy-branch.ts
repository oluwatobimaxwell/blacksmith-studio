import { deploymentsBranchesDeployCreateMutation, useApiMutation } from '@blacksmith/api'
import { branchQueryKeys } from './branch-query-keys'

/** Deploy a branch on the feature environment: its own record, made the first time. */
export function useDeployBranch(projectId: string) {
  return useApiMutation({ ...deploymentsBranchesDeployCreateMutation(), invalidateKeys: branchQueryKeys(projectId) })
}
