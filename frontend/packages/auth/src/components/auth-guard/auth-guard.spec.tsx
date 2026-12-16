import { describe, expect, it } from 'vitest'
import { Route, Routes, useLocation } from 'react-router-dom'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { AuthProvider } from '../auth-provider'
import { AuthGuard } from './auth-guard'
import { AuthPath } from '../../paths'
import { createMockAdapter, defaultUser } from '../../__tests__/mock-adapter'

function LoginProbe() {
  const { search } = useLocation()
  return <div>Login Screen{search}</div>
}

function Tree() {
  return (
    <Routes>
      <Route path={AuthPath.Login} element={<LoginProbe />} />
      <Route
        path="/secret"
        element={
          <AuthGuard>
            <div>Secret Content</div>
          </AuthGuard>
        }
      />
    </Routes>
  )
}

describe('AuthGuard', () => {
  it('should redirect to login with redirectTo set to the guarded path', async () => {
    const adapter = createMockAdapter({ initialUser: null })
    render(
      <AuthProvider adapter={adapter}>
        <Tree />
      </AuthProvider>,
      { routerEntries: ['/secret'] },
    )

    await waitFor(() => expect(screen.getByText('Login Screen?redirectTo=%2Fsecret')).toBeInTheDocument())
    expect(screen.queryByText('Secret Content')).not.toBeInTheDocument()
  })

  it('should render children when authenticated', async () => {
    const adapter = createMockAdapter({ initialUser: defaultUser() })
    render(
      <AuthProvider adapter={adapter}>
        <Tree />
      </AuthProvider>,
      { routerEntries: ['/secret'] },
    )

    await waitFor(() => expect(screen.getByText('Secret Content')).toBeInTheDocument())
  })
})
