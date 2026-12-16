import { describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { LineCommentCard } from '../components/code-comments/line-comment-card'
import type { CodeReview } from '../../review/hooks/use-code-review'
import type { LinePick } from '../../composer/utils/code-references'

const PICK: LinePick = { path: 'src/api/limits.ts', side: 'new', start: 12, end: 14, code: 'const limit = 20' }

function card({ canChat = true } = {}) {
  const review: CodeReview = { notes: [], comment: vi.fn(), isCommenting: false, move: vi.fn() }
  const chat = { teammate: { name: 'Maya', avatarUrl: null }, send: vi.fn(), attach: vi.fn(), attachNotes: vi.fn() }
  const onClose = vi.fn()
  render(<LineCommentCard pick={PICK} review={review} chat={canChat ? chat : null} onClose={onClose} />)
  return { review, chat, onClose }
}

describe('LineCommentCard', () => {
  it('should say which lines it is about, with the cursor in its box', () => {
    card()

    expect(screen.getByText('Comment on L12–14')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveFocus()
  })

  it('should keep the comment on the review with its lines, on Enter', async () => {
    const { review } = card()

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Why 20?{Enter}')

    expect(review.comment).toHaveBeenCalledWith(
      PICK,
      'Why 20?',
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })

  it('should close once the comment is saved', async () => {
    const { review, onClose } = card()
    vi.mocked(review.comment).mockImplementation((_pick, _text, callbacks) => callbacks.onSuccess?.(undefined))

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Read it from settings')
    await userEvent.click(screen.getByRole('button', { name: 'Comment' }))

    expect(onClose).toHaveBeenCalled()
  })

  it('should not save an empty comment', () => {
    card()

    expect(screen.getByRole('button', { name: 'Comment' })).toBeDisabled()
  })

  it('should let whoever chats send the lines to the teammate instead', async () => {
    const { chat, review, onClose } = card()

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Read it from settings')
    await userEvent.click(screen.getByRole('button', { name: 'Send to Maya' }))

    expect(chat.send).toHaveBeenCalledWith({ kind: 'lines', ...PICK, note: 'Read it from settings' })
    expect(review.comment).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })

  it('should keep the lines, with what was written, for the next message', async () => {
    const { chat } = card()

    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Look here')
    await userEvent.click(screen.getByRole('button', { name: 'Add to message' }))

    expect(chat.attach).toHaveBeenCalledWith({ kind: 'lines', ...PICK, note: 'Look here' })
  })

  it('should offer only Comment to someone who does not chat with the teammate', () => {
    card({ canChat: false })

    expect(screen.getByRole('button', { name: 'Comment' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Send to Maya' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add to message' })).not.toBeInTheDocument()
  })

  it('should close on Escape or its close button', async () => {
    const { onClose, review } = card()

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Message' }), { key: 'Escape' })
    await userEvent.click(screen.getByRole('button', { name: 'Cancel the comment' }))

    expect(onClose).toHaveBeenCalledTimes(2)
    expect(review.comment).not.toHaveBeenCalled()
  })
})
