import { useStudioHref } from '@/features/studio-panel'
import type { useOverview } from './use-overview'

/** What the home and its sidebar both say of the project: its name, the way into its code, and whether it has nothing
 *  in it yet, when the home is one empty state and has no sidebar. */
export function useHomeFacts(overview: ReturnType<typeof useOverview>) {
  const studioHref = useStudioHref(overview.project?.id ?? '')
  return {
    projectName: overview.project?.name ?? 'Project',
    codebaseHref: studioHref,
    isEmpty: !overview.isLoading && overview.isNew,
  }
}
