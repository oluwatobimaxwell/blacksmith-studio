import { describe, expect, it } from 'vitest'
import { Route, Routes, useLocation } from 'react-router-dom'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { AuthProvider } from '../auth-provider'
import { Auth } from './auth'
import { AuthPath } from '../../paths'
import { createMockAdapter, defaultUser } from '../../__tests__/mock-adapter'

function LoginProbe() {
  const { search } = useLocation()
  return <div>Login Page{search}</div>
}

function Tree({ extraAnonymousRoutes }: { extraAnonymousRoutes?: string[] }) {
  return (
    <Routes>
      <Route element={<Auth app="test" extraAnonymousRoutes={extraAnonymousRoutes} />}>
        <Route path={AuthPath.Login} element={<LoginProbe />} />
        <Route path="/" element={<div>Home Page</div>} />
        <Route path="/dashboard" element={<div>Dashboard</div>} />
        <Route path="/secret" element={<div>Secret</div>} />
      </Route>
    </Routes>
  )
}

describe('Auth (root wrapper)', () => {
  it('should render guarded route when authenticated', async () => {
    const adapter = createMockAdapter({ initialUser: defaultUser() })
    render(
      <AuthProvider adapter={adapter}>
        <Tree />
      </AuthProvider>,
      { routerEntries: ['/dashboard'] },
    )

    await waitFor(() => expect(screen.getByText('Dashboard')).toBeInTheDocument())
  })

  it('should redirect to login with redirectTo set when unauthenticated', async () => {
    const adapter = createMockAdapter({ initialUser: null })
    render(
      <AuthProvider adapter={adapter}>
        <Tree />
      </AuthProvider>,
      { routerEntries: ['/dashboard'] },
    )

    await waitFor(() => expect(screen.getByText('Login Page?redirectTo=%2Fdashboard')).toBeInTheDocument())
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument()
  })

  it('should let unauthenticated user view extraAnonymousRoutes', async () => {
    const adapter = createMockAdapter({ initialUser: null })
    render(
      <AuthProvider adapter={adapter}>
        <Tree extraAnonymousRoutes={['/']} />
      </AuthProvider>,
      { routerEntries: ['/'] },
    )

    await waitFor(() => expect(screen.getByText('Home Page')).toBeInTheDocument())
  })

  it('should redirect authenticated user from /login to home by default', async () => {
    const adapter = createMockAdapter({ initialUser: defaultUser() })
    render(
      <AuthProvider adapter={adapter}>
        <Tree extraAnonymousRoutes={['/']} />
      </AuthProvider>,
      { routerEntries: ['/login'] },
    )

    await waitFor(() => expect(screen.getByText('Home Page')).toBeInTheDocument())
  })

  it('should honour ?redirectTo when authenticated user lands on /login', async () => {
    const adapter = createMockAdapter({ initialUser: defaultUser() })
    render(
      <AuthProvider adapter={adapter}>
        <Tree extraAnonymousRoutes={['/']} />
      </AuthProvider>,
      { routerEntries: ['/login?redirectTo=%2Fsecret'] },
    )

    await waitFor(() => expect(screen.getByText('Secret')).toBeInTheDocument())
  })

  it('should ignore unsafe redirectTo values', async () => {
    const adapter = createMockAdapter({ initialUser: defaultUser() })
    render(
      <AuthProvider adapter={adapter}>
        <Tree extraAnonymousRoutes={['/']} />
      </AuthProvider>,
      { routerEntries: ['/login?redirectTo=%2F%2Fevil.com'] },
    )

    await waitFor(() => expect(screen.getByText('Home Page')).toBeInTheDocument())
  })
})
