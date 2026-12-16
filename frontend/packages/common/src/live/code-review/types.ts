import type { RawReviewsSnapshot } from '../../github/utils/active-reviews-snapshot'

/** The `data` of an `EventType.CodeReview` message: the project's reviews, whole, after any of them changed. */
export type CodeReviewEvent = { action: 'reviews' } & RawReviewsSnapshot

/** The `data` of an `EventType.CodeReviewStep` message: one thing a review just did. */
export interface CodeReviewStepEvent {
  action: 'step'
  pr_number: number
  task_id: string | null
  line: string
  seq: number
  kind?: 'step' | 'said'
  at?: string | null
}
