import type { WorkStep } from '../../utils/work-steps'

/** What a review on this project is doing right now.
 *
 *  `queued`: accepted, but the project's one checkout is busy with
 *  another pass. `reviewing`: reading the change. `cancelled`: somebody
 *  asked it to stop and it has not yet noticed.
 */
export type ReviewState = 'queued' | 'reviewing' | 'cancelled'

/** One active review on the project's repo. `taskId` is null for a pull
 *  request opened with no ticket; the drawer links to the PR instead. */
export interface ActiveReview {
  prNumber: number
  taskId: string | null
  sprintId: string | null
  /** The ticket's code, blank when no ticket owns the pull request. */
  taskCode: string
  state: ReviewState
  /** Unix seconds, when it entered `state`. */
  since: number | null
  /** What the read has done so far, oldest first. */
  steps: WorkStep[]
}

export interface ActiveReviewsSnapshot {
  projectId: string
  /** When the snapshot was true, so the page's copy and the socket's can be told apart. */
  at: string | null
  reviews: ActiveReview[]
}

/** The snapshot as `apps/github/services/active_reviews.py` builds it. */
export interface RawReviewsSnapshot {
  project_id: string
  at?: string | null
  reviews: RawReview[]
}

interface RawReview {
  pr_number: number
  task_id: string | null
  sprint_id: string | null
  task_code?: string | null
  state?: string | null
  since?: number | null
  steps?: { seq?: number | null; line?: string | null; kind?: 'step' | 'said'; at?: string | null }[] | null
}

/** A pull request under review as a reader knows it: by its ticket where one owns it. */
export function reviewLabel(review: ActiveReview): string {
  return review.taskCode ? `${review.taskCode} (PR #${review.prNumber})` : `PR #${review.prNumber}`
}

/** The snapshot as the client reads it, from the endpoint or the socket. */
export function toActiveReviews(raw: RawReviewsSnapshot | null | undefined): ActiveReviewsSnapshot {
  return {
    projectId: raw?.project_id ?? '',
    at: raw?.at ?? null,
    reviews: (raw?.reviews ?? []).map((review) => ({
      prNumber: review.pr_number,
      taskId: review.task_id,
      sprintId: review.sprint_id,
      taskCode: review.task_code ?? '',
      state: asReviewState(review.state),
      since: review.since ?? null,
      steps: asSteps(review.steps),
    })),
  }
}

/** A state the client does not recognise reads as `queued`, the one that claims least. */
function asReviewState(raw: string | null | undefined): ReviewState {
  return raw === 'reviewing' || raw === 'cancelled' ? raw : 'queued'
}

/** The trail, without anything unusable. */
function asSteps(raw: RawReview['steps']): WorkStep[] {
  return (raw ?? [])
    .map((step) => ({ seq: step?.seq ?? 0, line: (step?.line ?? '').trim(), kind: step?.kind, at: step?.at ?? null }))
    .filter((step) => step.line.length > 0)
}
