import type { Task } from '@blacksmith/api'

/** What asking for a review says: a first one, or another after one already posted. */
export function reviewRequestWords(
  task: Pick<Task, 'github_pr_number' | 'latest_review_result'>,
  reviewerName: string,
) {
  const isAgain = Boolean(task.latest_review_result)
  const pr = task.github_pr_number ? `PR #${task.github_pr_number}` : "this ticket's pull request"
  return {
    title: isAgain ? 'Request a new review?' : 'Request a review?',
    description: `${reviewerName} will review ${pr}${isAgain ? ' again' : ''}. A ticket not yet in review is moved there first.`,
    queued: isAgain ? `${reviewerName} will take another look shortly.` : `${reviewerName} will read it shortly.`,
  }
}
