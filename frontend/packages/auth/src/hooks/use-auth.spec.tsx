import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@blacksmith/test-utils'
import { describe, expect, it } from 'vitest'
import { AuthProvider } from '../components/auth-provider'
import { createMockAdapter, defaultUser } from '../__tests__/mock-adapter'
import { useAuth } from './use-auth'

const STALE_KEY = ['previous-user', 'projects'] as const

function Probe() {
  const { logout } = useAuth()
  const queryClient = useQueryClient()
  const [cached, setCached] = useState('unknown')

  const snapshot = () => setCached(queryClient.getQueryData(STALE_KEY) ? 'present' : 'gone')

  return (
    <div>
      <button
        data-testid="seed"
        onClick={() => {
          queryClient.setQueryData(STALE_KEY, [{ id: 1 }])
          snapshot()
        }}
      >
        seed
      </button>
      <button data-testid="logout" onClick={() => logout.mutate(undefined, { onSuccess: snapshot })}>
        logout
      </button>
      <span data-testid="cached">{cached}</span>
    </div>
  )
}

describe('useAuth.logout', () => {
  it('should clear the react-query cache so the next user cannot see prior data', async () => {
    const adapter = createMockAdapter({ initialUser: defaultUser() })
    render(
      <AuthProvider adapter={adapter}>
        <Probe />
      </AuthProvider>,
    )

    await act(async () => {
      screen.getByTestId('seed').click()
    })
    expect(screen.getByTestId('cached').textContent).toBe('present')

    await act(async () => {
      screen.getByTestId('logout').click()
    })

    await waitFor(() => expect(screen.getByTestId('cached').textContent).toBe('gone'))
  })
})
