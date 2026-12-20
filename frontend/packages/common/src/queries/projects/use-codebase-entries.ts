import { useApiQuery, type CodebaseDirListing } from '@blacksmith/api'
import { codebaseEntriesOptions } from './codebase-entries-options'
import type { CodebaseSource } from './codebase-source'
import { isKnownSource } from './is-known-source'

export type { CodebaseDirListing }

/**
 * One folder of a codebase: the project's, on a branch when one is named; one ticket's branch; one chat's; or a
 * Studio app's the chat works on, as its latest save has it.
 *
 * Mounted once per open folder rather than once for the tree, so a
 * request costs what somebody just clicked. React Query then holds
 * each folder under its own key, which is what makes collapsing and
 * reopening free.
 */
export function useCodebaseEntries(source: CodebaseSource | undefined, path: string, enabled = true) {
  // A repository that is not there yet, or a path that is not, is an
  // answer rather than a blip. Retrying spends four requests to reach
  // the same 400.
  return useApiQuery({
    ...codebaseEntriesOptions(source ?? { projectId: '' }, path),
    enabled: enabled && isKnownSource(source),
    retry: false,
  })
}
