import { describe, expect, it } from 'vitest'
import { Route, Routes } from 'react-router-dom'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { AuthProvider } from '../../components/auth-provider'
import ResetPasswordPage from './reset-password-page'
import { createMockAdapter } from '../../__tests__/mock-adapter'

describe('ResetPasswordPage', () => {
  it('should call adapter.confirmPasswordReset with oobCode and new password', async () => {
    const adapter = createMockAdapter()
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <Routes>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Routes>
      </AuthProvider>,
      { routerEntries: ['/reset-password?oobCode=abc123'] },
    )

    await user.type(screen.getByLabelText(/^new password/i), 'newpass1234')
    await user.type(screen.getByLabelText(/confirm new password/i), 'newpass1234')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    await waitFor(() => expect(adapter.confirmPasswordReset).toHaveBeenCalledWith('abc123', 'newpass1234'))
  })

  it('should reject mismatched passwords', async () => {
    const adapter = createMockAdapter()
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <Routes>
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Routes>
      </AuthProvider>,
      { routerEntries: ['/reset-password?oobCode=abc123'] },
    )

    await user.type(screen.getByLabelText(/^new password/i), 'newpass1234')
    await user.type(screen.getByLabelText(/confirm new password/i), 'different555')
    await user.click(screen.getByRole('button', { name: /update password/i }))

    await waitFor(() => expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument())
    expect(adapter.confirmPasswordReset).not.toHaveBeenCalled()
  })
})
