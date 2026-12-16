import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { GithubReconnectBanner } from '../components/github-reconnect-banner'

const { status } = vi.hoisted(() => ({ status: { reason: 'ok', isLoading: false, isError: false } }))

vi.mock('@/api/hooks/github', () => ({ useGithubStatus: () => status }))
vi.mock('@blacksmith/common/github', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGithubOAuthPopup: () => ({ isConnecting: false, start: vi.fn(), errorMessage: null }),
}))

describe('GithubReconnectBanner', () => {
  it('should ask the developer to reconnect once their GitHub connection is gone', () => {
    status.reason = 'oauth_missing'

    render(<GithubReconnectBanner teammateName="Maya" />)

    expect(screen.getByText(/Maya cannot open or update pull requests as you/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Reconnect GitHub/ })).toBeInTheDocument()
  })

  it('should say nothing while the status is still loading', () => {
    Object.assign(status, { reason: 'oauth_missing', isLoading: true })

    render(<GithubReconnectBanner teammateName="Maya" />)

    expect(screen.queryByText(/GitHub connection has ended/)).not.toBeInTheDocument()
    status.isLoading = false
  })

  it('should say nothing while the connection is live', () => {
    status.reason = 'ok'

    render(<GithubReconnectBanner teammateName="Maya" />)

    expect(screen.queryByText(/GitHub connection has ended/)).not.toBeInTheDocument()
  })
})
