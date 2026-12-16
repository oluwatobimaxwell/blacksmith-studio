import { projectsNotesListOptions, projectsNotesListQueryKey, useApiQuery, type ProjectNote } from '@blacksmith/api'

export type { ProjectNote }
export { projectsNotesListQueryKey }

interface UseNotesArgs {
  projectId: string | undefined
  /** Optional state filter — exact match against
   *  `captured | in_brief | in_task | addressed`. */
  state?: string
  /** `true` narrows to addressed notes only, `false` to the working
   *  set (every other state). `undefined` (default) returns both. */
  resolved?: boolean
}

/**
 * Lists the apprentice's captured notes for a project, newest first.
 * Backend does the resolved / unresolved split — the `resolved`
 * query param drives the segment filter on the notes page. Disabled
 * until `projectId` is known so the caller doesn't have to gate the
 * call site.
 */
export function useNotes({ projectId, state, resolved }: UseNotesArgs) {
  const query: {
    project_id: string
    state?: string
    resolved?: boolean
  } = { project_id: projectId ?? '' }
  if (state) query.state = state
  if (resolved !== undefined) query.resolved = resolved
  return useApiQuery({
    ...projectsNotesListOptions({ query }),
    enabled: !!projectId,
  })
}
