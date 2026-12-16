import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { AuthProvider } from './auth-provider'
import { useAuth } from '../../hooks/use-auth'
import { createMockAdapter, defaultUser } from '../../__tests__/mock-adapter'

function Probe() {
  const { user, isLoading, isAuthenticated } = useAuth()
  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="authed">{String(isAuthenticated)}</span>
      <span data-testid="email">{user?.email ?? 'none'}</span>
    </div>
  )
}

describe('AuthProvider', () => {
  it('should expose authenticated user from adapter on init', async () => {
    const adapter = createMockAdapter({ initialUser: defaultUser() })
    render(
      <AuthProvider adapter={adapter}>
        <Probe />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('false'))
    expect(screen.getByTestId('authed').textContent).toBe('true')
    expect(screen.getByTestId('email').textContent).toBe('user@example.com')
  })

  it('should expose unauthenticated state when adapter has no user', async () => {
    const adapter = createMockAdapter({ initialUser: null })
    render(
      <AuthProvider adapter={adapter}>
        <Probe />
      </AuthProvider>,
    )

    await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('false'))
    expect(screen.getByTestId('authed').textContent).toBe('false')
    expect(screen.getByTestId('email').textContent).toBe('none')
  })

  it('should throw when useAuth called outside provider', () => {
    const orig = console.error
    console.error = () => {}
    expect(() => render(<Probe />)).toThrow(/within an AuthProvider/)
    console.error = orig
  })
})
