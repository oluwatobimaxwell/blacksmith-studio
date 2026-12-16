import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { WorkspaceShell } from './workspace-shell'

describe('WorkspaceShell', () => {
  it('renders children inside the workspace card', () => {
    render(<WorkspaceShell>Body</WorkspaceShell>)
    expect(screen.getByText('Body')).toBeInTheDocument()
  })

  it('renders the outer rail slot when provided', () => {
    render(<WorkspaceShell outerRail={<nav data-testid="rail">R</nav>}>Body</WorkspaceShell>)
    expect(screen.getByTestId('rail')).toBeInTheDocument()
  })

  it('renders the inner sidebar slot when provided', () => {
    render(<WorkspaceShell innerSidebar={<aside data-testid="sidebar">S</aside>}>Body</WorkspaceShell>)
    expect(screen.getByTestId('sidebar')).toBeInTheDocument()
  })

  it('omits the close button when onClose is not provided', () => {
    render(<WorkspaceShell>Body</WorkspaceShell>)
    expect(screen.queryByRole('button', { name: /close/i })).toBeNull()
  })

  it('shows the close button and fires onClose when provided', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<WorkspaceShell onClose={onClose}>Body</WorkspaceShell>)
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('uses a custom closeLabel for the close button', () => {
    render(
      <WorkspaceShell onClose={() => {}} closeLabel="Close project">
        Body
      </WorkspaceShell>,
    )
    expect(screen.getByRole('button', { name: 'Close project' })).toBeInTheDocument()
  })

  it('renders extras outside the workspace card', () => {
    render(<WorkspaceShell extras={<div data-testid="extras">drawer</div>}>Body</WorkspaceShell>)
    expect(screen.getByTestId('extras')).toBeInTheDocument()
  })

  it('renders the topBar slot above the card when provided', () => {
    render(<WorkspaceShell topBar={<div data-testid="topbar">notice</div>}>Body</WorkspaceShell>)
    expect(screen.getByTestId('topbar')).toBeInTheDocument()
  })
})
