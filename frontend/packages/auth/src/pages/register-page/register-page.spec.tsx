import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { AuthProvider } from '../../components/auth-provider'
import RegisterPage from './register-page'
import { createMockAdapter, defaultUser } from '../../__tests__/mock-adapter'

describe('RegisterPage', () => {
  it('should call adapter.signUpWithEmail with form values on submit', async () => {
    const adapter = createMockAdapter()
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <RegisterPage />
      </AuthProvider>,
    )

    await user.type(screen.getByLabelText(/name/i), 'Jane')
    await user.type(screen.getByLabelText(/^email$/i), 'jane@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'pw12345678')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => expect(adapter.signUpWithEmail).toHaveBeenCalledWith('jane@example.com', 'pw12345678', 'Jane'))
  })

  it('should report an email signup to onSignedUp', async () => {
    const adapter = createMockAdapter()
    const onSignedUp = vi.fn()
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <RegisterPage onSignedUp={onSignedUp} />
      </AuthProvider>,
    )

    await user.type(screen.getByLabelText(/^email$/i), 'jane@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'pw12345678')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    await waitFor(() => expect(onSignedUp).toHaveBeenCalledWith(defaultUser(), 'email'))
  })

  it('should report a Google sign-in to onSignedUp only when it created the account', async () => {
    const adapter = createMockAdapter({
      socialSignInResult: { success: true, user: defaultUser(), isNewUser: true },
    })
    const onSignedUp = vi.fn()
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <RegisterPage onSignedUp={onSignedUp} />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: /continue with google/i }))

    await waitFor(() => expect(onSignedUp).toHaveBeenCalledWith(defaultUser(), 'google'))
  })

  it('should not report a returning Google user as a signup', async () => {
    const adapter = createMockAdapter({
      socialSignInResult: { success: true, user: defaultUser(), isNewUser: false },
    })
    const onSignedUp = vi.fn()
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <RegisterPage onSignedUp={onSignedUp} />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: /continue with google/i }))

    await waitFor(() => expect(adapter.signInWithSocial).toHaveBeenCalled())
    expect(onSignedUp).not.toHaveBeenCalled()
  })

  it('should say accounts are by invitation and leave out our terms where sign-up is invite-only', () => {
    render(
      <AuthProvider adapter={createMockAdapter()} isSignUpInviteOnly>
        <RegisterPage />
      </AuthProvider>,
    )
    expect(screen.getByText(/accounts here are by invitation/i)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /terms/i })).not.toBeInTheDocument()
  })
})
