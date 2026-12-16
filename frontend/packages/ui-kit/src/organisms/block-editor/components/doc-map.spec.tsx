import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { DocMapState } from '../use-doc-map'
import { DocMap } from './doc-map'

function map(overrides: Partial<DocMapState> = {}): DocMapState {
  const state = {
    scrollRef: { current: null },
    headings: [
      { id: 'a', level: 1, text: 'Plan' },
      { id: 'b', level: 2, text: 'Risks' },
    ],
    activeId: 'b',
    jump: vi.fn(),
    isPinned: true,
    setPinned: vi.fn(),
    ...overrides,
  }
  return { ...state, isSidebarShown: state.isPinned && state.headings.length > 0 }
}

// The map shows on wide views only, which the test window is not, so its parts are found among hidden ones.
describe('DocMap', () => {
  it('should show nothing for a doc without headings', () => {
    render(<DocMap map={map({ headings: [] })} />)

    expect(screen.queryByRole('navigation', { name: 'Contents', hidden: true })).not.toBeInTheDocument()
  })

  it('should mark the heading being read and go to one when it is chosen', async () => {
    const state = map()
    render(<DocMap map={state} />)

    expect(screen.getByRole('button', { name: 'Risks', hidden: true })).toHaveAttribute('aria-current', 'location')
    await userEvent.click(screen.getByRole('button', { name: 'Plan', hidden: true }))

    expect(state.jump).toHaveBeenCalledWith('a')
  })

  it('should put the contents back into the map when they are unpinned', async () => {
    const state = map()
    render(<DocMap map={state} />)

    await userEvent.click(screen.getByRole('button', { name: 'Unpin contents', hidden: true }))

    expect(state.setPinned).toHaveBeenCalledWith(false)
  })
})
