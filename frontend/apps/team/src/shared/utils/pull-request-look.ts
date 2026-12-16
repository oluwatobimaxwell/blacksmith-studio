import { GitMerge, GitPullRequest, GitPullRequestArrow, GitPullRequestDraft, type LucideIcon } from 'lucide-react'

/** How an open pull request's review stands. */
export type PullRequestState = 'approved' | 'changes' | 'review' | 'draft'

/** Ready to merge first, drafts last. */
export const PULL_REQUEST_ORDER: Record<PullRequestState, number> = { approved: 0, changes: 1, review: 2, draft: 3 }

/** How each review state reads: the group it is listed under, its mark and the colour token it is shown in. */
export const PULL_REQUEST_LOOK: Record<PullRequestState, { group: string; icon: LucideIcon; color: string }> = {
  approved: { group: 'Ready to merge', icon: GitMerge, color: 'success' },
  changes: { group: 'Changes requested', icon: GitPullRequestArrow, color: 'warning' },
  review: { group: 'In review', icon: GitPullRequest, color: 'blue.400' },
  draft: { group: 'Drafts', icon: GitPullRequestDraft, color: 'ink.faint' },
}

/** One review state and how many pull requests are in it. */
export interface PullRequestCount {
  state: PullRequestState
  count: number
}

/** Each review state, ready to merge first. */
export const PULL_REQUEST_STATES = (Object.keys(PULL_REQUEST_ORDER) as PullRequestState[]).sort(
  (a, b) => PULL_REQUEST_ORDER[a] - PULL_REQUEST_ORDER[b],
)

/** Counts by review state as a list, ready to merge first, the empty ones left out. */
export function pullRequestCountList(counts: Record<PullRequestState, number>): PullRequestCount[] {
  return PULL_REQUEST_STATES.map((state) => ({ state, count: counts[state] })).filter((each) => each.count > 0)
}

/** How many are open, whatever their review. */
export function pullRequestTotal(counts: Record<PullRequestState, number>): number {
  return PULL_REQUEST_STATES.reduce((sum, state) => sum + counts[state], 0)
}
