import { useBuildPath } from '@/router/use-build-path'
import { Path } from '@/router/paths'
import type { useOverview } from './use-overview'

/** What the home and its sidebar both say of the project: its name, the way into its code, and whether it has nothing
 *  in it yet, when the home is one empty state and has no sidebar. */
export function useHomeFacts(overview: ReturnType<typeof useOverview>) {
  const p = useBuildPath()
  return {
    projectName: overview.project?.name ?? 'Project',
    codebaseHref: p.build(Path.ProjectStudio),
    isEmpty: !overview.isLoading && overview.isNew,
  }
}
