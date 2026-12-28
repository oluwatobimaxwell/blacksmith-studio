import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { GithubReconnectCard } from '../components/github-step'

const button = vi.hoisted(() => ({ onConnected: undefined as (() => void) | undefined }))
vi.mock('@/shared/components/connect-github-button', () => ({
  ConnectGithubButton: ({ label, onConnected }: { label: string; onConnected?: () => void }) => {
    button.onConnected = onConnected
    return <button type="button">{label}</button>
  },
}))

describe('GithubReconnectCard', () => {
  it('should offer to reconnect GitHub, saying what the teammate cannot do without it', () => {
    render(<GithubReconnectCard teammateName="Ravi" />)

    expect(screen.getByText(/Ravi cannot open or update pull requests as you/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reconnect GitHub' })).toBeInTheDocument()
  })

  it('should say GitHub is connected once it is, with no button left', async () => {
    const { rerender } = render(<GithubReconnectCard teammateName="Ravi" />)

    await vi.waitFor(() => expect(button.onConnected).toBeDefined())
    button.onConnected?.()
    rerender(<GithubReconnectCard teammateName="Ravi" />)

    expect(await screen.findByText('GitHub is connected again. Tell Ravi to carry on.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reconnect GitHub' })).not.toBeInTheDocument()
  })
})
