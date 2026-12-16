import { PullRequestStatusEnum, TaskStatusEnum, type Task } from '@blacksmith/api'

/**
 * A finished ticket whose code never landed.
 *
 * Blacksmith deliberately does not merge on the apprentice's behalf —
 * GitHub write credentials and merge posture belong to them — so
 * "done, but the PR is still open" is a state the product creates and
 * then has to keep telling the truth about. Until now it said so once,
 * in a toast, and forgot: `merge_warning` is set on the instance and
 * never persisted. The ticket reads as finished on the board and the
 * change is not in the repo.
 *
 * A null `pull_request_status` means no local `PullRequest` row backs
 * the linked number — the PR was linked by hand, or the webhook that
 * would have created the row never arrived. That is *unknown*, not
 * unmerged, and it is deliberately not flagged: a persistent warning
 * that is wrong never goes away on its own, so a silent miss is the
 * cheaper error. Resolving unknowns is a separate job.
 */
export function isDoneWithUnmergedPr(task: Task): boolean {
  if (task.status !== TaskStatusEnum.DONE) return false
  if (!task.github_pr_number) return false

  const status = task.pull_request_status
  if (!status) return false

  return status !== PullRequestStatusEnum.MERGED
}
