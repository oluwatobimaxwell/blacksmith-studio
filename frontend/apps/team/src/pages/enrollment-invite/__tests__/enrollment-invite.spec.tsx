import { describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { useLocation } from 'react-router-dom'
import { renderRoute, screen } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import EnrollmentInvitePage from '../enrollment-invite'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const INVITE = '/enrollments/invite/tok-1'

vi.mock('@blacksmith/auth', async (importOriginal) => {
  const { useLocation: location } = await import('react-router-dom')
  return {
    ...(await importOriginal<Record<string, unknown>>()),
    useAuth: () => ({ user: null, loading: false, logout: { mutate: vi.fn() } }),
    AuthPath: { Login: '/login', Register: '/register' },
    // Stands in for the real hook: the way back is wherever they are.
    useRedirectAfterAuth: () => {
      const { pathname } = location()
      return { buildAuthTo: (to: string) => ({ pathname: to, search: `?redirectTo=${encodeURIComponent(pathname)}` }) }
    },
  }
})

function AuthProbe() {
  const { pathname, search } = useLocation()
  return <div data-testid="auth-page">{pathname + search}</div>
}

function openInvite() {
  server.use(
    http.get(`${API}/api/organizations/enrollments/invite/:token/`, () =>
      HttpResponse.json({
        id: 'e1',
        organization: 'org-1',
        organization_name: 'Forge Labs',
        organization_kind: 'team',
        invited_email: 'ada@forge.dev',
        status: 'invited',
        program: null,
      }),
    ),
  )
  return renderRoute(
    [
      { path: '/enrollments/invite/:token', element: <EnrollmentInvitePage /> },
      { path: '/login', element: <AuthProbe /> },
      { path: '/register', element: <AuthProbe /> },
    ],
    { initialEntries: [INVITE] },
  )
}

describe('EnrollmentInvitePage', () => {
  it('should bring them back to the invite after they sign in', async () => {
    const { user } = openInvite()

    await user.click(await screen.findByRole('button', { name: 'I already have an account' }))

    expect(await screen.findByTestId('auth-page')).toHaveTextContent(`/login?redirectTo=${encodeURIComponent(INVITE)}`)
  })

  it('should bring them back to the invite after they create an account', async () => {
    const { user } = openInvite()

    await user.click(await screen.findByRole('button', { name: 'Create an account to accept' }))

    expect(await screen.findByTestId('auth-page')).toHaveTextContent(
      `/register?redirectTo=${encodeURIComponent(INVITE)}`,
    )
  })

  it('should tell someone what they are invited to', async () => {
    openInvite()

    expect(await screen.findByRole('heading', { name: 'You’re invited to join Forge Labs' })).toBeInTheDocument()
    expect(screen.getByText('ada@forge.dev')).toBeInTheDocument()
  })
})
