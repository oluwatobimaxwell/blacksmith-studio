import { describe, expect, it } from 'vitest'
import type { ChannelMessage } from '../../../realtime'
import type { ActiveReviewsSnapshot } from '../../../github/utils/active-reviews-snapshot'
import type { CodeReviewEvent, CodeReviewStepEvent } from '../types'
import { liveReviews } from '../utils/live-reviews'

const message = (data: CodeReviewEvent) => ({ data }) as ChannelMessage<CodeReviewEvent>
const stepMessage = (data: CodeReviewStepEvent) => ({ data }) as ChannelMessage<CodeReviewStepEvent>
const review = (pr_number: number, state = 'reviewing') => ({
  pr_number,
  task_id: 't1',
  sprint_id: 's1',
  state,
  since: 1,
})
const snapshot = (at: string, ...reviews: ReturnType<typeof review>[]) =>
  message({ action: 'reviews', project_id: 'p1', at, reviews })
const step = (pr_number: number, seq: number, line: string) =>
  stepMessage({ action: 'step', pr_number, task_id: 't1', line, seq })

const fetched: ActiveReviewsSnapshot = {
  projectId: 'p1',
  at: '2026-09-25T10:00:00Z',
  reviews: [{ prNumber: 8, taskId: 't1', sprintId: 's1', taskCode: '', state: 'queued', since: 1, steps: [] }],
}

describe('liveReviews', () => {
  it('should show what the page loaded until the socket says otherwise', () => {
    expect(liveReviews(fetched, [], []).map((r) => [r.prNumber, r.state])).toEqual([[8, 'queued']])
  })

  it('should show the newest set the socket sent', () => {
    const reviews = liveReviews(fetched, [snapshot('2026-09-25T10:01:00Z', review(8, 'reviewing'))], [])

    expect(reviews.map((r) => [r.prNumber, r.state])).toEqual([[8, 'reviewing']])
  })

  it('should take a review down when the socket sends the set without it', () => {
    expect(liveReviews(fetched, [snapshot('2026-09-25T10:02:00Z')], [])).toEqual([])
  })

  it('should keep the page copy when it is newer than the socket copy', () => {
    const reviews = liveReviews(fetched, [snapshot('2026-09-25T09:59:00Z')], [])

    expect(reviews.map((r) => r.prNumber)).toEqual([8])
  })

  it('should show the steps the socket sent for each review', () => {
    const reviews = liveReviews(fetched, [], [step(8, 1, 'reading `views.py`'), step(9, 1, 'not this one')])

    expect(reviews[0]?.steps.map((s) => s.line)).toEqual(['reading `views.py`'])
  })

  it('should not show an earlier pass of the same pull request', () => {
    const reviews = liveReviews(
      fetched,
      [],
      [step(8, 1, 'the last pass'), step(8, 2, 'the last pass, again'), step(8, 1, 'this pass')],
    )

    expect(reviews[0]?.steps.map((s) => s.line)).toEqual(['this pass'])
  })
})
