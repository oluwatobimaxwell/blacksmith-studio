import { projectsMembersCandidatesListOptions, useApiQuery } from '@blacksmith/api'

/** Enrolled org members not yet on the roster. Owner-only — pass
 * `enabled: false` via `isOwner` for plain members so the query
 * never fires a 403. */
export function useProjectMemberCandidates(projectId: string | undefined, isOwner: boolean) {
  return useApiQuery({
    ...projectsMembersCandidatesListOptions({
      path: { id: projectId ?? '' },
    }),
    enabled: Boolean(projectId) && isOwner,
  })
}
