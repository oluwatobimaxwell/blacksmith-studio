import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { PendingMessage } from '../components/pending-message'
import { pendingMessage } from '@/stores'
import { outgoingOf } from '../utils/outgoing-message'

describe('PendingMessage', () => {
  it('should show what was sent at once, as on its way', () => {
    render(
      <PendingMessage pending={outgoingOf(pendingMessage('Add the button'))} onRetry={vi.fn()} onDiscard={vi.fn()} />,
    )

    expect(screen.getByText('Add the button')).toBeInTheDocument()
    expect(screen.getByText('Sending…')).toBeInTheDocument()
  })

  it('should say why it was not sent, and send it again or let it go', async () => {
    const failed = {
      ...outgoingOf(pendingMessage('Add the button')),
      status: 'failed' as const,
      error: 'Top up to keep chatting.',
    }
    const onRetry = vi.fn()
    const onDiscard = vi.fn()
    render(<PendingMessage pending={failed} onRetry={onRetry} onDiscard={onDiscard} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Not sent. Top up to keep chatting.')
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))

    expect(onRetry).toHaveBeenCalledWith(failed.key)
    expect(onDiscard).toHaveBeenCalledWith(failed.key)
  })

  it('should offer no Remove where the chat cannot drop a message', () => {
    const failed = { ...outgoingOf(pendingMessage('Add the button')), status: 'failed' as const, error: '' }
    render(<PendingMessage pending={failed} onRetry={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument()
  })
})
