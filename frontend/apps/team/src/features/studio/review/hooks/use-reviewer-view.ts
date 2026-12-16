import { useCurrentProject } from '@/shared/hooks'
import type { StudioBranch } from '../../utils/studio-branch'
import { useLiveReviewOf } from './use-live-review-of'
import { THE_REVIEWER } from '@/shared/utils'

/** The code review tab: the review running on the pull request, if one is, and the reviewer. */
export function useReviewerView(work: StudioBranch) {
  const { projectId = '' } = useCurrentProject()
  return { projectId, review: useLiveReviewOf(projectId, work.prNumber), reviewer: THE_REVIEWER }
}
