import type { Environment, Task } from '@blacksmith/api'
import type { BranchEnvironmentShown } from '@blacksmith/common/environments'
import {
  PULL_REQUEST_ORDER,
  PULL_REQUEST_STATES,
  type PullRequestCount,
  type PullRequestState,
} from '@/shared/utils/pull-request-look'
import { branchEnvironment } from '@/shared/utils/branch-environment'

/** A pull request the sprint still has open, and how its review stands. */
export interface OpenPullRequest {
  task: Task
  number: number
  url: string
  state: PullRequestState
  /** Its branch's feature environment, once one deployed. */
  environment: BranchEnvironmentShown | null
}

function reviewState(task: Task): PullRequestState {
  if (task.pull_request_status === 'draft') return 'draft'
  if (task.latest_review_result === 'approved') return 'approved'
  if (task.latest_review_result === 'changes_requested') return 'changes'
  return 'review'
}

/** The sprint's open and draft pull requests, the ones ready to merge first, each with its branch's feature
 *  environment among the project's `environments`. */
export function openPullRequests(tasks: Task[], environments: readonly Environment[]): OpenPullRequest[] {
  return tasks
    .filter(
      (task) => task.github_pr_number && (task.pull_request_status === 'open' || task.pull_request_status === 'draft'),
    )
    .map((task) => ({
      task,
      number: task.github_pr_number as number,
      url: task.github_pr_url,
      state: reviewState(task),
      environment: branchEnvironment(task.github_branch, environments),
    }))
    .sort((a, b) => PULL_REQUEST_ORDER[a.state] - PULL_REQUEST_ORDER[b.state])
}

/** The pull requests by how their review stands, the ones ready to merge first, empty states left out. */
export function pullRequestGroups(
  pullRequests: OpenPullRequest[],
): { state: PullRequestState; pullRequests: OpenPullRequest[] }[] {
  return PULL_REQUEST_STATES.map((state) => ({
    state,
    pullRequests: pullRequests.filter((pr) => pr.state === state),
  })).filter((group) => group.pullRequests.length > 0)
}

/** How many open pull requests are in each review state, ready to merge first, the empty ones left out. */
export function pullRequestCounts(pullRequests: OpenPullRequest[]): PullRequestCount[] {
  return pullRequestGroups(pullRequests).map((group) => ({ state: group.state, count: group.pullRequests.length }))
}
