import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import ConnectorCallbackPage from '../connector-callback'
import { useFinishConnectorSignIn } from '@/api/hooks/connectors'

vi.mock('@/api/hooks/connectors', () => ({ useFinishConnectorSignIn: vi.fn() }))

describe('ConnectorCallbackPage', () => {
  it('should hand the sign-in back once', () => {
    const mutate = vi.fn()
    vi.mocked(useFinishConnectorSignIn).mockReturnValue({ mutate, error: null } as never)

    render(<ConnectorCallbackPage />, { routerEntries: ['/connectors/callback?code=c1&state=s1'] })

    expect(mutate).toHaveBeenCalledTimes(1)
    expect(mutate.mock.calls[0]?.[0]).toEqual({ body: { code: 'c1', state: 's1' } })
    expect(screen.getByText('Finishing signing in…')).toBeInTheDocument()
  })

  it('should say the sign-in did not happen when the service sent nothing back', () => {
    vi.mocked(useFinishConnectorSignIn).mockReturnValue({ mutate: vi.fn(), error: null } as never)

    render(<ConnectorCallbackPage />, { routerEntries: ['/connectors/callback?error=access_denied'] })

    expect(screen.getByText(/cancelled, or the service turned it down/)).toBeInTheDocument()
  })
})
