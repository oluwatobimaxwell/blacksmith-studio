import { useMemo } from 'react'
import { ChannelKind, EventType, useWebsocket } from '../../realtime'
import type { ActiveReview } from '../../github/utils/active-reviews-snapshot'
import { mergeSteps, type WorkStep } from '../../utils/work-steps'
import type { CodeReviewStepEvent } from './types'
import { stepsOfThisPass } from './utils/live-reviews'

/** Enough for every step of one review. */
const STEPS = 300

/** One review's trail: what the snapshot carried, with the steps its pull request has sent since. */
export function useLiveReviewSteps(projectId: string, review: ActiveReview): WorkStep[] {
  const { messages } = useWebsocket<CodeReviewStepEvent, never>(
    ChannelKind.Project,
    projectId,
    EventType.CodeReviewStep,
    { limit: STEPS, where: { pr_number: review.prNumber } },
  )
  return useMemo(
    () => mergeSteps(review.steps, stepsOfThisPass(messages, review.prNumber)),
    [review.steps, review.prNumber, messages],
  )
}
