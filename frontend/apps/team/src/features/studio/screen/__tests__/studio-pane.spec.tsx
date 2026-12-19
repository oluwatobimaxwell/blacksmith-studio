import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { StudioPane } from '../components/pane/studio-pane'
import type { StudioSideState } from '../hooks/use-studio-side'
import type { StudioTabsState } from '../hooks/use-studio-tabs'

const tabs = {
  open: [],
  order: { keys: [], onMove: () => {} },
  addMenu: { pages: [], apps: [] },
  launcher: { studio: [], apps: [] },
} as unknown as StudioTabsState

function show(side: StudioSideState['side']) {
  const state = {
    side,
    isPhone: false,
    toggleDetails: vi.fn(),
    togglePane: vi.fn(),
    toggleFull: vi.fn(),
    showChat: vi.fn(),
  }
  render(
    <StudioPane
      tabs={tabs}
      side={state}
      page={<p>Page</p>}
      step={null}
      leading={<button type="button">Show the chats</button>}
    />,
  )
  return state
}

describe('StudioPane', () => {
  it('should widen the tabs over the chat from the strip, with the sidebar switch left to the bar', async () => {
    const side = show('pane')

    expect(screen.queryByRole('button', { name: 'Show the chats' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Full width' }))
    expect(side.toggleFull).toHaveBeenCalled()
  })

  it('should bring the chat back from the full width, with the sidebar switch first on the strip', async () => {
    const side = show('full')

    expect(screen.getByRole('button', { name: 'Show the chats' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show session' }))
    expect(side.toggleFull).toHaveBeenCalled()
  })
})
