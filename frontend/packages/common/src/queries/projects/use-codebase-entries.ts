import {
  projectSessionsBranchEntriesRetrieveOptions,
  projectsCodebaseEntriesRetrieveOptions,
  tasksBranchEntriesRetrieveOptions,
  useApiQuery,
  type CodebaseDirListing,
} from '@blacksmith/api'
import type { CodebaseSource } from './codebase-source'
import { sourceIds } from './source-ids'

export type { CodebaseDirListing }

/**
 * One folder of a codebase: the project's, on a branch when one is named; one ticket's branch; or one chat's.
 *
 * Mounted once per open folder rather than once for the tree, so a
 * request costs what somebody just clicked. React Query then holds
 * each folder under its own key, which is what makes collapsing and
 * reopening free.
 */
export function useCodebaseEntries(source: CodebaseSource | undefined, path: string, enabled = true) {
  const { projectId, taskId, sessionId, branch: ref } = sourceIds(source)
  // A repository that is not there yet, or a path that is not, is an
  // answer rather than a blip. Retrying spends four requests to reach
  // the same 400.
  const project = useApiQuery({
    ...projectsCodebaseEntriesRetrieveOptions({
      path: { id: projectId },
      query: ref ? { path, branch: ref } : { path },
    }),
    enabled: enabled && !!projectId,
    retry: false,
  })
  const branch = useApiQuery({
    ...tasksBranchEntriesRetrieveOptions({ path: { id: taskId }, query: { path } }),
    enabled: enabled && !!taskId,
    retry: false,
  })
  const chat = useApiQuery({
    ...projectSessionsBranchEntriesRetrieveOptions({ path: { id: sessionId }, query: { path } }),
    enabled: enabled && !!sessionId,
    retry: false,
  })
  return sessionId ? chat : taskId ? branch : project
}
