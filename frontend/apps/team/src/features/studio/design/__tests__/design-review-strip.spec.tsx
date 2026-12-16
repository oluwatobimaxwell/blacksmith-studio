import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { sessionTarget } from '@/api/hooks/chat'
import { studioActions } from '@/stores'
import { DesignReviewStrip } from '../components/design-review/design-review-strip'

const { review } = vi.hoisted(() => ({ review: { current: null as unknown } }))

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatDesignReview: () => ({ state: review.current, isLoading: false }),
}))

const note = (id: string, state: string) => ({ id, state })

describe('DesignReviewStrip', () => {
  it('should say how far the notes have come and open them in the Reviews tab', async () => {
    review.current = {
      reviews: [],
      can_review: true,
      notes: [note('a', 'open'), note('b', 'addressed'), note('c', 'resolved')],
    }
    render(<DesignReviewStrip target={sessionTarget('p1', 's1')} />)

    expect(screen.getByLabelText('1 of 3 resolved')).toBeInTheDocument()
    expect(screen.getByText('1 open')).toBeInTheDocument()
    expect(screen.getByText('1 to confirm')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Design review, open the notes' }))
    expect(studioActions.get('s1')).toMatchObject({ page: 'review', reviews: 'design' })
  })

  it('should show the latest verdict', () => {
    review.current = { reviews: [{ result: 'approved' }], can_review: true, notes: [] }
    render(<DesignReviewStrip target={sessionTarget('p1', 's1')} />)

    expect(screen.getByText('Approved')).toBeInTheDocument()
  })

  it('should stay out of the way with no verdict and no notes', () => {
    review.current = { reviews: [], can_review: true, notes: [] }
    render(<DesignReviewStrip target={sessionTarget('p1', 's1')} />)

    expect(screen.queryByText('Design review')).toBeNull()
  })
})
