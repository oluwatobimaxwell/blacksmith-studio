import type { useOverview } from './use-overview'

/** What the home says of the project: its name, and whether it has nothing in it yet, when the home is one empty state
 *  with no head. */
export function useHomeFacts(overview: ReturnType<typeof useOverview>) {
  return {
    projectName: overview.project?.name ?? 'Project',
    isEmpty: !overview.isLoading && overview.isNew,
  }
}
