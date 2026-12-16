import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { sessionTarget } from '@/api/hooks/chat'
import { studioActions } from '@/stores'
import { CodeReviewStrip } from '../components/code-review-strip'

const { comments } = vi.hoisted(() => ({ comments: { current: [] as unknown[] } }))

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatCodeReview: () => ({ notes: comments.current, isLoading: false }),
}))

describe('CodeReviewStrip', () => {
  it('should say where the comments stand and open them in the Reviews tab', async () => {
    comments.current = [
      { id: 'a', state: 'open' },
      { id: 'b', state: 'open' },
      { id: 'c', state: 'resolved' },
    ]
    render(<CodeReviewStrip target={sessionTarget('p1', 's1')} />)

    expect(screen.getByText('2 open')).toBeInTheDocument()
    expect(screen.getByLabelText('1 of 3 resolved')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Code comments, open the notes' }))
    expect(studioActions.get('s1')).toMatchObject({ page: 'review', reviews: 'code' })
  })

  it('should say all are resolved once they are', () => {
    comments.current = [{ id: 'a', state: 'resolved' }]
    render(<CodeReviewStrip target={sessionTarget('p1', 's1')} />)

    expect(screen.getByText('All resolved')).toBeInTheDocument()
  })

  it('should stay out of the way with no comments', () => {
    comments.current = []
    render(<CodeReviewStrip target={sessionTarget('p1', 's1')} />)

    expect(screen.queryByText('Code comments')).toBeNull()
  })
})
