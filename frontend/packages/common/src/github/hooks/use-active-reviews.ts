import {
  githubProjectsActiveReviewsRetrieve,
  githubProjectsActiveReviewsRetrieveQueryKey,
  useApiQuery,
} from '@blacksmith/api'
import { toActiveReviews, type ActiveReviewsSnapshot, type RawReviewsSnapshot } from '../utils/active-reviews-snapshot'

/**
 * What is being reviewed on the project when the page opened. From then
 * on the project's channel sends the whole set whenever it changes; read
 * the two together with `useLiveReviews`.
 */
export function useActiveReviews(projectId: string | undefined) {
  return useApiQuery<ActiveReviewsSnapshot>({
    enabled: !!projectId,
    queryKey: githubProjectsActiveReviewsRetrieveQueryKey({ path: { project_id: projectId ?? '' } }),
    queryFn: async () => {
      const { data } = await githubProjectsActiveReviewsRetrieve({
        throwOnError: true,
        path: { project_id: projectId ?? '' },
      })
      return toActiveReviews(data as RawReviewsSnapshot)
    },
  })
}
