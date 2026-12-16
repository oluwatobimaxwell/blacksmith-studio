import { PULL_REQUEST_LOOK, type PullRequestState } from '@/shared/utils/pull-request-look'
import type { OpenPullRequest } from './open-pull-requests'

/** A pull request's road, in order: written, reviewed, sent back for changes, ready to merge. */
const ROAD: readonly PullRequestState[] = ['draft', 'review', 'changes', 'approved']

/** One step of the review pipeline: its state, its name and mark, and how many pull requests stand there. */
export interface PipelineStep {
  state: PullRequestState
  label: string
  count: number
}

/** The open pull requests along their road, a step for each state, empty steps kept so the road reads whole. */
export function pullRequestPipeline(pullRequests: OpenPullRequest[]): PipelineStep[] {
  return ROAD.map((state) => ({
    state,
    label: PULL_REQUEST_LOOK[state].group,
    count: pullRequests.filter((pr) => pr.state === state).length,
  }))
}
