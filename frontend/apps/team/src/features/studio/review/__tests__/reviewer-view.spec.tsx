import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import type { ActiveReview } from '@blacksmith/common/github'
import { sessionTarget } from '@/api/hooks/chat'
import { ReviewerView } from '../components/reviewer-view'

const live = vi.hoisted(() => ({ review: null as ActiveReview | null }))

vi.mock('../hooks/use-reviewer-view', () => ({
  useReviewerView: () => ({
    projectId: 'p1',
    review: live.review,
    reviewer: { name: 'The reviewer', avatarUrl: undefined },
  }),
}))
vi.mock('@blacksmith/common/review-drawer', async (actual) => ({
  ...(await actual<typeof import('@blacksmith/common/review-drawer')>()),
  LiveReviewActivity: () => <div>The steps so far</div>,
  CancelReviewButton: () => <button type="button">Stop the review</button>,
}))

const work = { target: sessionTarget('p1', 's1'), branch: 'chat/tidy', hasPr: true, prNumber: 80, base: '', apps: [], isMade: true }

describe('ReviewerView', () => {
  it('should show the review reading the pull request, step by step, and stopping it', () => {
    live.review = {
      prNumber: 80,
      taskId: null,
      sprintId: null,
      taskCode: '',
      state: 'reviewing',
      since: null,
      steps: [],
    }

    render(<ReviewerView work={work} />)

    expect(screen.getByText('The reviewer on pull request #80')).toBeInTheDocument()
    expect(screen.getByText('The steps so far')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stop the review' })).toBeInTheDocument()
  })

  it('should say no review is running, and where what it said is, once it has finished', () => {
    live.review = null

    render(<ReviewerView work={work} />)

    expect(screen.getByText('The reviewer is not reviewing right now')).toBeInTheDocument()
  })
})
