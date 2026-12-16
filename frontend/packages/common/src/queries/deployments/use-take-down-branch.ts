import { deploymentsBranchesTakeDownCreateMutation, useApiMutation } from '@blacksmith/api'
import { branchQueryKeys } from './branch-query-keys'

/** Take a branch down from the feature environment, its data with it; its next deploy opens it again. */
export function useTakeDownBranch(projectId: string) {
  return useApiMutation({ ...deploymentsBranchesTakeDownCreateMutation(), invalidateKeys: branchQueryKeys(projectId) })
}
