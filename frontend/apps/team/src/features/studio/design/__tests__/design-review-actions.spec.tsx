import { taskTarget } from '@/api/hooks/chat'
import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { DesignReviewActions } from '../components/design-review/design-review-actions'

const { give, send, review } = vi.hoisted(() => ({
  review: { current: { notes: [] as unknown[], reviews: [] as unknown[] } as Record<string, unknown> },
  give: vi.fn((_args: unknown, cbs?: { onSuccess?: () => void }) => cbs?.onSuccess?.()),
  send: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  usePostChatMessage: () => ({ send }),
  useGiveDesignReview: () => ({ mutate: give, isPending: false }),
  useChatDesignReview: () => ({ state: review.current, isLoading: false }),
}))

describe('DesignReviewActions', () => {
  it('should approve the design once confirmed', async () => {
    give.mockClear()
    render(<DesignReviewActions target={taskTarget('t1')} />)

    await userEvent.click(screen.getByRole('button', { name: 'Approve design' }))
    expect(give).not.toHaveBeenCalled()
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Approve' }))

    expect(give).toHaveBeenCalledWith({ result: 'approved' }, expect.anything())
  })

  it('should say which notes stay open when the design is approved', async () => {
    review.current = {
      notes: [{ id: 'n1', text: 'Cut off.', page_url: '', width: 'phone', picture_url: '', state: 'open' }],
      reviews: [],
    }
    render(<DesignReviewActions target={taskTarget('t1')} />)

    await userEvent.click(screen.getByRole('button', { name: 'Approve design' }))

    expect(await screen.findByText(/1 design note is still open, and approving leaves it open/)).toBeInTheDocument()
    review.current = { notes: [], reviews: [] }
  })

  it('should ask what to change when no notes go with it, and pass it to the teammate', async () => {
    render(<DesignReviewActions target={taskTarget('t1')} />)

    await userEvent.click(screen.getByRole('button', { name: 'Send back' }))
    const drawer = await screen.findByRole('dialog')
    expect(within(drawer).getByRole('button', { name: 'Send back' })).toBeDisabled()
    await userEvent.type(within(drawer).getByLabelText('What to change'), 'More space above the button.')
    await userEvent.click(within(drawer).getByRole('button', { name: 'Send back' }))

    expect(give).toHaveBeenCalledWith(
      { result: 'changes_requested', note: 'More space above the button.', uploadIds: [] },
      expect.anything(),
    )
    expect(send).toHaveBeenCalledWith({
      body: expect.stringContaining('More space above the button.'),
      designNoteIds: [],
    })
  })

  it('should send the open design notes back, needing nothing more said', async () => {
    review.current = {
      reviews: [],
      notes: [
        { id: 'a1b2c3d4-1', text: 'Cut off.', page_url: '', width: 'phone', picture_url: '', state: 'open' },
        { id: 'e5f6a7b8-2', text: 'Done.', page_url: '', width: 'desktop', picture_url: '', state: 'resolved' },
      ],
    }
    render(<DesignReviewActions target={taskTarget('t1')} />)

    await userEvent.click(screen.getByRole('button', { name: 'Send back, with 1 open note' }))
    const drawer = await screen.findByRole('dialog')
    expect(within(drawer).getByRole('checkbox', { name: 'With the 1 open design note' })).toBeChecked()
    await userEvent.click(within(drawer).getByRole('button', { name: 'Send back' }))

    expect(give).toHaveBeenLastCalledWith(
      { result: 'changes_requested', note: '1 design note to fix.', uploadIds: [] },
      expect.anything(),
    )
    expect(send).toHaveBeenLastCalledWith({
      body: expect.stringMatching(
        /^\/design-notes\n\n\*\*Design note a1b2c3d4\*\* · Phone\n> Cut off\.\n\nThe design review asked for changes:/,
      ),
      designNoteIds: ['a1b2c3d4-1'],
    })
    review.current = { notes: [], reviews: [] }
  })

  it('should sit on the bar over the page only for whoever may decide, saying once it is approved', () => {
    review.current = { can_review: true, notes: [], reviews: [{ result: 'approved' }] }
    const { unmount } = render(<DesignReviewActions target={taskTarget('t1')} inBar />)

    expect(screen.getByRole('button', { name: 'Approved' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Send back' })).toBeEnabled()
    unmount()

    review.current = { can_review: false, notes: [], reviews: [] }
    render(<DesignReviewActions target={taskTarget('t1')} inBar />)
    expect(screen.queryByRole('button', { name: 'Send back' })).not.toBeInTheDocument()
    review.current = { notes: [], reviews: [] }
  })
})
