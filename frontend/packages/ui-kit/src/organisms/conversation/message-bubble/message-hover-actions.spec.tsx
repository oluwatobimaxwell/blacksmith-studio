import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { MessageHoverActions } from './message-hover-actions'

describe('MessageHoverActions', () => {
  it('should offer copy on its own when nothing else is wired', () => {
    // An agent turn: there is text worth copying, but nothing to
    // retry or edit.
    render(<MessageHoverActions text="the answer" />)

    expect(screen.getByLabelText('Copy message')).toBeInTheDocument()
    expect(screen.queryByLabelText('Retry')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Edit and retry')).not.toBeInTheDocument()
  })

  it('should offer all three when retry and edit are wired', () => {
    render(<MessageHoverActions text="the ask" onRetry={vi.fn()} onEdit={vi.fn()} />)

    expect(screen.getByLabelText('Copy message')).toBeInTheDocument()
    expect(screen.getByLabelText('Retry')).toBeInTheDocument()
    expect(screen.getByLabelText('Edit and retry')).toBeInTheDocument()
  })

  it('should call the handler behind each action', async () => {
    const onRetry = vi.fn()
    const onEdit = vi.fn()
    const { user } = render(<MessageHoverActions text="x" onRetry={onRetry} onEdit={onEdit} />)

    await user.click(screen.getByLabelText('Retry'))
    await user.click(screen.getByLabelText('Edit and retry'))

    expect(onRetry).toHaveBeenCalledOnce()
    expect(onEdit).toHaveBeenCalledOnce()
  })
})
