import { useStateParam } from '../../hooks/use-state-param'
import { useEnvironments } from '../../queries/deployments'
import { featureBranches } from '../utils/feature-branches'

/** The feature environment's branches, kept live, and the one opened beside them, kept in the address. */
export function useFeatureBranches(projectId: string) {
  const environments = useEnvironments(projectId)
  const [opened, open] = useStateParam('branch', '')
  return {
    branches: featureBranches(environments.data),
    isLoading: environments.isPending,
    opened,
    open,
    close: () => open(''),
  }
}
