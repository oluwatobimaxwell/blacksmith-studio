import { projectsBranchesListOptions, useApiQuery } from '@blacksmith/api'

export function useProjectBranches(id: string | undefined) {
  return useApiQuery({
    ...projectsBranchesListOptions({ path: { id: id ?? '' } }),
    enabled: !!id,
  })
}
