import { useWatch, type UseFormReturn } from 'react-hook-form'
import { servesBranches } from '../../environments/branch/utils/serves-branches'
import { useProjectBranches } from '../../queries/projects'
import { branchOptions } from '../utils/branch-options'
import type { EnvironmentGeneralValues } from '../utils/environment-general-schema'

/** An environment form's type and branch, which go together: the branches it can deploy, and none for a feature
 *  environment, which deploys each branch on its own, so picking that type clears it. */
export function useEnvironmentKindBranch(
  projectId: string,
  form: UseFormReturn<EnvironmentGeneralValues>,
  savedBranch: string,
) {
  const branches = useProjectBranches(projectId)
  // Subscribed, not read off the form: the form changes these in place, which React does not see.
  const kind = useWatch({ control: form.control, name: 'kind' })
  return {
    kind,
    setKind: (next: EnvironmentGeneralValues['kind']) => {
      form.setValue('kind', next, { shouldDirty: true })
      if (servesBranches(next)) form.setValue('branch', '', { shouldDirty: true })
    },
    branchOptions: branchOptions(branches.data ?? [], savedBranch),
    isLoadingBranches: branches.isPending,
    canPickBranch: !servesBranches(kind),
  }
}

export type EnvironmentKindBranchModel = ReturnType<typeof useEnvironmentKindBranch>
