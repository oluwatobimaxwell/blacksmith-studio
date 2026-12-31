import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { AuthProvider } from '../../components/auth-provider'
import LoginPage from './login-page'
import { createMockAdapter, defaultUser } from '../../__tests__/mock-adapter'

describe('LoginPage', () => {
  it('should ask for the email, then its password, and sign in with both', async () => {
    const adapter = createMockAdapter()
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <LoginPage />
      </AuthProvider>,
    )

    expect(screen.queryByLabelText(/^password$/i)).not.toBeInTheDocument()
    await user.type(screen.getByLabelText(/^email$/i), 'jane@example.com')
    await user.click(screen.getByRole('button', { name: /^continue with email$/i }))

    expect(await screen.findByText('jane@example.com')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /continue with github/i })).not.toBeInTheDocument()
    await user.type(screen.getByLabelText(/^password$/i), 'pw12345678')
    await user.click(screen.getByRole('button', { name: /^sign in$/i }))

    await waitFor(() => expect(adapter.signInWithEmail).toHaveBeenCalledWith('jane@example.com', 'pw12345678'))
  })

  it('should go back to the email step to give another address', async () => {
    const { user } = render(
      <AuthProvider adapter={createMockAdapter()}>
        <LoginPage />
      </AuthProvider>,
    )

    await user.type(screen.getByLabelText(/^email$/i), 'jane@example.com')
    await user.click(screen.getByRole('button', { name: /^continue with email$/i }))
    await user.click(await screen.findByRole('button', { name: /^change$/i }))

    expect(screen.getByLabelText(/^email$/i)).toHaveValue('jane@example.com')
    expect(screen.queryByLabelText(/^password$/i)).not.toBeInTheDocument()
  })

  it('should offer only email where the sign-in has no social providers', async () => {
    render(
      <AuthProvider adapter={createMockAdapter({ socialProviders: [] })}>
        <LoginPage />
      </AuthProvider>,
    )

    expect(await screen.findByRole('button', { name: /^continue with email$/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /continue with (github|google)/i })).not.toBeInTheDocument()
    expect(screen.queryByText(/^or$/i)).not.toBeInTheDocument()
  })

  it('should not move on without a valid email', async () => {
    const adapter = createMockAdapter()
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <LoginPage />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: /^continue with email$/i }))

    await waitFor(() => expect(screen.getByText(/email is required/i)).toBeInTheDocument())
    expect(screen.queryByLabelText(/^password$/i)).not.toBeInTheDocument()
    expect(adapter.signInWithEmail).not.toHaveBeenCalled()
  })

  it('should report a Google sign-in from the login page too, when it created the account', async () => {
    // Firebase creates the account silently on first use, so the same
    // "Continue with Google" button on the login page can also be the
    // moment someone signs up.
    const adapter = createMockAdapter({
      socialSignInResult: { success: true, user: defaultUser(), isNewUser: true },
    })
    const onSignedUp = vi.fn()
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <LoginPage onSignedUp={onSignedUp} />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: /continue with google/i }))

    await waitFor(() => expect(onSignedUp).toHaveBeenCalledWith(defaultUser(), 'google'))
  })

  it('should sign in with GitHub and report a new account as a GitHub sign-up', async () => {
    const adapter = createMockAdapter({
      socialSignInResult: { success: true, user: defaultUser(), isNewUser: true },
    })
    const onSignedUp = vi.fn()
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <LoginPage onSignedUp={onSignedUp} />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: /continue with github/i }))

    await waitFor(() => expect(onSignedUp).toHaveBeenCalledWith(defaultUser(), 'github'))
    expect(adapter.signInWithSocial).toHaveBeenCalledWith('github')
  })

  it('should show why a GitHub sign-in was refused', async () => {
    const adapter = createMockAdapter({
      socialSignInResult: {
        success: false,
        error: { code: 'auth/400', message: 'We couldn’t get an email address from that account.' },
      },
    })
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <LoginPage />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: /continue with github/i }))

    expect(await screen.findByText(/couldn’t get an email address/i)).toBeInTheDocument()
  })

  it('should say nothing when the sign-in popup is closed', async () => {
    const adapter = createMockAdapter({
      socialSignInResult: {
        success: false,
        error: { code: 'auth/popup-closed-by-user', message: 'Sign-in was cancelled.' },
      },
    })
    const { user } = render(
      <AuthProvider adapter={adapter}>
        <LoginPage />
      </AuthProvider>,
    )

    await user.click(screen.getByRole('button', { name: /continue with github/i }))

    await waitFor(() => expect(adapter.signInWithSocial).toHaveBeenCalled())
    expect(screen.queryByText(/cancelled/i)).not.toBeInTheDocument()
  })

  it('should offer an account to anyone, and hide the offer where sign-up is invite-only', () => {
    const { unmount } = render(
      <AuthProvider adapter={createMockAdapter()}>
        <LoginPage />
      </AuthProvider>,
    )
    expect(screen.getByText(/create an account/i)).toBeInTheDocument()
    unmount()

    render(
      <AuthProvider adapter={createMockAdapter()} isSignUpInviteOnly>
        <LoginPage />
      </AuthProvider>,
    )
    expect(screen.queryByText(/create an account/i)).not.toBeInTheDocument()
  })
})
