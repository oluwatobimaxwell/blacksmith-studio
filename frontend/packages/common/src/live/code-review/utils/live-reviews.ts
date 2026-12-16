import type { ChannelMessage } from '../../../realtime'
import {
  toActiveReviews,
  type ActiveReview,
  type ActiveReviewsSnapshot,
} from '../../../github/utils/active-reviews-snapshot'
import { mergeSteps, type WorkStep } from '../../../utils/work-steps'
import type { CodeReviewEvent, CodeReviewStepEvent } from '../types'

/**
 * The project's reviews: the newer of the page's snapshot and the last one
 * the socket sent, each with the steps sent since its pass began.
 */
export function liveReviews(
  fetched: ActiveReviewsSnapshot | undefined,
  snapshots: readonly ChannelMessage<CodeReviewEvent>[],
  steps: readonly ChannelMessage<CodeReviewStepEvent>[],
): ActiveReview[] {
  const sent = snapshots[snapshots.length - 1]
  const current = newer(fetched, sent ? toActiveReviews(sent.data) : undefined)
  return (current?.reviews ?? []).map((review) => ({
    ...review,
    steps: mergeSteps(review.steps, stepsOfThisPass(steps, review.prNumber)),
  }))
}

function newer(a: ActiveReviewsSnapshot | undefined, b: ActiveReviewsSnapshot | undefined) {
  if (!a || !b) return a ?? b
  return (b.at ?? '') >= (a.at ?? '') ? b : a
}

/** A pass numbers its steps from one, so the steps since the numbering
 *  last started again are this pass's, and the ones before an earlier's. */
export function stepsOfThisPass(
  messages: readonly ChannelMessage<CodeReviewStepEvent>[],
  prNumber: number,
): WorkStep[] {
  const mine = messages.map(({ data }) => data).filter((data) => data.pr_number === prNumber)
  const began = mine.reduce(
    (start, data, index) => (data.seq <= (mine[index - 1]?.seq ?? -Infinity) ? index : start),
    0,
  )
  return mine
    .slice(began)
    .map((data) => ({ seq: data.seq, line: data.line, kind: data.kind ?? 'step', at: data.at ?? null }))
}
