import type { ReviewFinding } from '@blacksmith/api'
import { useChatChanges, useChatReviews } from '@/api/hooks/chat'
import type { StudioBranch } from '../../utils/studio-branch'

const NO_NOTES: ReviewFinding[] = []

/**
 * The change on a ticket's or a chat's branch, file by file: its sandbox's while one is running, uncommitted work
 * included, else its pull request's once one is open, and the branch against its base before that; or, given a push,
 * only what that one reply pushed. With the pull request reviewed, what its latest round said about the code.
 */
export function useStudioCode(work: StudioBranch, push: string | null = null) {
  const { data, isLoading, errorMessage } = useChatChanges(work.target, push)
  const hasChange = Boolean(work.branch || work.hasPr || data?.length)
  // Newest first. Only the latest round speaks to the code as it stands.
  const { data: rounds } = useChatReviews(work.target, { enabled: work.hasPr })
  return {
    hasChange,
    files: data ?? [],
    notes: rounds?.[0]?.findings ?? NO_NOTES,
    isLoading,
    errorMessage: errorMessage ?? null,
  }
}
