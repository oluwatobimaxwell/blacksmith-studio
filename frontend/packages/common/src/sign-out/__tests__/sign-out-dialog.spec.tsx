import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { SignOutDialog } from '../sign-out-dialog'

describe('SignOutDialog', () => {
  it('should ask before signing out', () => {
    render(<SignOutDialog isOpen onClose={vi.fn()} onConfirm={vi.fn()} isLoading={false} />)

    expect(screen.getByText('Sign out?')).toBeInTheDocument()
  })

  it('should sign out only once confirmed', async () => {
    const onConfirm = vi.fn()
    const onClose = vi.fn()
    const { user } = render(<SignOutDialog isOpen onClose={onClose} onConfirm={onConfirm} isLoading={false} />)

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onConfirm).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(onConfirm).toHaveBeenCalledOnce()
  })
})
