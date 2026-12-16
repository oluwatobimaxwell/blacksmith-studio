import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { AuthProvider } from '../../components/auth-provider'
import ChangePasswordPage from './change-password-page'
import { createMockAdapter, defaultUser } from '../../__tests__/mock-adapter'

describe('ChangePasswordPage', () => {
  it('should call adapter.changePassword with current and new password', async () => {
    const adapter = createMockAdapter({ initialUser: defaultUser() })
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <ChangePasswordPage />
      </AuthProvider>,
    )

    await user.type(screen.getByLabelText(/current password/i), 'oldpass123')
    await user.type(screen.getByLabelText(/^new password/i), 'newpass456')
    await user.type(screen.getByLabelText(/confirm new password/i), 'newpass456')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    await waitFor(() => expect(adapter.changePassword).toHaveBeenCalledWith('oldpass123', 'newpass456'))
    expect(screen.getByText(/password has been updated/i)).toBeInTheDocument()
  })
})
