import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { OverflowItem } from './overflow-item'
import { OverflowRow } from './overflow-row'

/** Every item is 40 wide; the row is `room` wide. */
function lay(room: number) {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(40)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(room)
}

const tools = ['Files', 'Tickets', 'Notes', 'Actions'].map((name) => <button key={name}>{name}</button>)

describe('OverflowRow', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('should show every item on one line when they fit', () => {
    lay(400)
    render(<OverflowRow gap={0}>{tools}</OverflowRow>)

    expect(screen.getByRole('button', { name: 'Actions' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'More' })).not.toBeInTheDocument()
  })

  it('should put what does not fit behind a button that opens it', async () => {
    lay(120)
    render(<OverflowRow gap={0}>{tools}</OverflowRow>)

    expect(screen.getByRole('button', { name: 'Files' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tickets' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Notes' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'More' }))

    expect(await screen.findByRole('button', { name: 'Notes' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Actions' })).toBeInTheDocument()
  })

  it('should keep a pinned item in its place, moving the others behind the button first', () => {
    lay(120)
    render(
      <OverflowRow gap={0}>
        <button>Files</button>
        <button>Tickets</button>
        <button>Notes</button>
        <OverflowItem isPinned>
          <button>Actions</button>
        </OverflowItem>
      </OverflowRow>,
    )

    expect(screen.getByRole('button', { name: 'Files' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Actions' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tickets' })).not.toBeInTheDocument()
  })
})
