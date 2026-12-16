import { useMemo } from 'react'
import { useLiveReviews } from '../live'
import { useCodebaseAccess, useRebuildCodebaseAccess } from '../queries/projects'
import { describeCodebaseStatus, syncedWhen, type CodebaseSummary } from '../codebase'

export interface UseCodebaseSummaryResult extends CodebaseSummary {
  reviewsInFlight: number
  rebuild: () => void
  isRebuilding: boolean
}

/** The codebase block's one line, the PRs being reviewed right now,
 *  and the Rebuild action, from the settings page's own hooks. */
export function useCodebaseSummary(projectId: string): UseCodebaseSummaryResult {
  const access = useCodebaseAccess({ projectId })
  const { reviews } = useLiveReviews(projectId)
  const rebuild = useRebuildCodebaseAccess(projectId)
  return useMemo(
    () => ({
      ...describeCodebaseStatus(access.data, syncedWhen),
      reviewsInFlight: reviews.length,
      rebuild: () => rebuild.mutate({ path: { id: projectId ?? '' } }),
      isRebuilding: rebuild.isPending,
    }),
    [access.data, reviews, rebuild, projectId],
  )
}
