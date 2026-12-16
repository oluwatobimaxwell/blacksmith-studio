import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { AuthProvider } from '../../components/auth-provider'
import ForgotPasswordPage from './forgot-password-page'
import { createMockAdapter } from '../../__tests__/mock-adapter'

describe('ForgotPasswordPage', () => {
  it('should call adapter.sendPasswordResetEmail and show success on submit', async () => {
    const adapter = createMockAdapter()
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <ForgotPasswordPage />
      </AuthProvider>,
    )

    await user.type(screen.getByLabelText(/email/i), 'jane@example.com')
    await user.click(screen.getByRole('button', { name: /send reset link/i }))

    await waitFor(() => expect(adapter.sendPasswordResetEmail).toHaveBeenCalledWith('jane@example.com'))
    expect(screen.getByText(/link is on its way/i)).toBeInTheDocument()
  })
})
