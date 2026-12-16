import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { StudioBar } from '../components/header/studio-bar'
import type { StudioSideState } from '../hooks/use-studio-side'

function sideOf(side: StudioSideState['side']): StudioSideState {
  return { side, isPhone: false, toggleDetails: vi.fn(), togglePane: vi.fn(), toggleFull: vi.fn(), showChat: vi.fn() }
}

function show({ side = sideOf('details'), onBack = vi.fn() } = {}) {
  render(
    <StudioBar
      title="Add the logout button"
      status={{ text: 'Agent is ready', tone: 'ready' }}
      backLabel="Back to the project"
      onBack={onBack}
      side={side}
      details={<p>Where the work stands</p>}
    />,
  )
}

describe('StudioBar', () => {
  it('should show the chat it is about, and where its session stands', () => {
    show()

    expect(screen.getByText('Add the logout button')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Agent is ready')
  })

  it('should leave going live to the tabs, with no button of its own', () => {
    show()

    expect(screen.queryByRole('button', { name: 'Go live' })).not.toBeInTheDocument()
  })

  it('should switch the details and the tabs beside the chat, saying which is shown', async () => {
    const side = sideOf('details')
    show({ side })

    expect(screen.getByRole('button', { name: 'Hide the details' })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Show the tabs' }))

    expect(side.togglePane).toHaveBeenCalled()
  })

  it('should open the details in a popover while the tabs are open, keeping the tabs', async () => {
    const side = sideOf('pane')
    show({ side })

    await userEvent.click(screen.getByRole('button', { name: 'Show the details' }))

    expect(await screen.findByText('Where the work stands')).toBeInTheDocument()
    expect(side.toggleDetails).not.toHaveBeenCalled()
    expect(side.togglePane).not.toHaveBeenCalled()
  })

  it("should name the bar's icon buttons on hover", async () => {
    show()

    await userEvent.hover(screen.getByRole('button', { name: 'Show the tabs' }))

    expect(await screen.findByRole('tooltip', { name: 'Show the tabs' })).toBeInTheDocument()
  })

  it('should go back', async () => {
    const onBack = vi.fn()
    show({ onBack })

    await userEvent.click(screen.getByRole('button', { name: 'Back to the project' }))

    expect(onBack).toHaveBeenCalled()
  })
})
