import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { ActiveReview } from '@blacksmith/common/github'
import { sessionTarget } from '@/api/hooks/chat'
import { RequestReviewRow } from '../components/request-review-row'
import { ReviewingLine } from '../components/reviewing-line'
import { studioActions } from '@/stores'

const live = vi.hoisted(() => ({ reviews: [] as ActiveReview[] }))

vi.mock('@blacksmith/common/live', async (actual) => ({
  ...(await actual<typeof import('@blacksmith/common/live')>()),
  useLiveReviews: () => ({ reviews: live.reviews, isLoading: false }),
  useLiveReviewSteps: (_: string, review: ActiveReview) => review.steps,
}))
const asking = vi.hoisted(() => ({ request: vi.fn() }))
vi.mock('@/api/hooks/project-sessions', () => ({
  useRequestChatReview: () => ({ isPending: false, request: asking.request }),
}))

const work = { target: sessionTarget('p1', 's1'), branch: 'chat/tidy', hasPr: true, prNumber: 80, base: '', apps: [], isMade: true }

function reviewing(over: Partial<ActiveReview> = {}): ActiveReview {
  return {
    prNumber: 80,
    taskId: null,
    sprintId: null,
    taskCode: '',
    state: 'reviewing',
    since: null,
    steps: [{ seq: 1, line: 'Reading `api/auth.py`' }],
    ...over,
  }
}

describe('ReviewingLine', () => {
  it('should show the reviewer at work on the pull request, live, opening the review in its tab', async () => {
    live.reviews = [reviewing()]

    render(<ReviewingLine projectId="p1" work={work} />)

    expect(screen.getByText('The reviewer is reviewing')).toBeInTheDocument()
    expect(screen.getByText('Reading `api/auth.py`')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /The reviewer is reviewing/ }))
    expect(studioActions.get('s1').page).toBe('reviewer')
  })

  it('should tell the chat, as a card, that the review runs in a session of its own', () => {
    live.reviews = [reviewing()]

    render(<ReviewingLine projectId="p1" work={work} isCard />)

    expect(screen.getByText('The reviewer is reviewing pull request #80')).toBeInTheDocument()
    expect(screen.getByText('In a session of its own · Reading `api/auth.py`')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /The reviewer is reviewing pull request #80/ })).toBeInTheDocument()
  })

  it('should say a review waiting its turn is next, by what it is waiting for', () => {
    live.reviews = [reviewing({ state: 'queued', steps: [] })]

    render(<ReviewingLine projectId="p1" work={work} />)

    expect(screen.getByText('The reviewer reviews this next')).toBeInTheDocument()
    expect(screen.getByText('Waiting to start')).toBeInTheDocument()
  })

  it('should show nothing while no review runs on this pull request', () => {
    live.reviews = [reviewing({ prNumber: 12 })]

    render(<ReviewingLine projectId="p1" work={work} />)

    expect(screen.queryByText(/reviewing|reviews this next/)).not.toBeInTheDocument()
  })

  it('should offer to ask the reviewer from the pull request while no review runs on it', async () => {
    live.reviews = []

    const { user } = render(<ReviewingLine projectId="p1" work={work} idle={<RequestReviewRow sessionId="s1" />} />)
    await user.click(screen.getByRole('button', { name: 'Request review' }))

    expect(screen.getByText('Not reviewed yet')).toBeInTheDocument()
    expect(asking.request).toHaveBeenCalledOnce()
  })

  it('should show the running review in place of the offer', () => {
    live.reviews = [reviewing()]

    render(<ReviewingLine projectId="p1" work={work} idle={<RequestReviewRow sessionId="s1" />} />)

    expect(screen.queryByRole('button', { name: 'Request review' })).not.toBeInTheDocument()
  })
})
