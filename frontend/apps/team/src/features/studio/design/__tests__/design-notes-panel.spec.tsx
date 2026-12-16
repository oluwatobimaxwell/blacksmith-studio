import { taskTarget } from '@/api/hooks/chat'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { Task } from '@blacksmith/api'
import { DesignNotesPanel } from '../components/design-notes/design-notes-panel'
import { DesignNotesChatContext } from '../components/design-notes/design-notes-chat-context'

const { review, write, move, place } = vi.hoisted(() => ({
  review: { current: { can_review: true, notes: [] as unknown[] } },
  write: vi.fn(),
  move: vi.fn(),
  place: { open: vi.fn() },
}))

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatDesignReview: () => ({ state: review.current, isLoading: false }),
  useWriteDesignNote: () => ({ mutate: write, isPending: false }),
  useMoveDesignNote: () => ({ mutate: move }),
  useRedrawDesignNote: () => ({ mutate: vi.fn(), isPending: false }),
}))
vi.mock('../hooks/use-design-place', () => ({
  useDesignPlace: () => ({ at: 'https://staging.example.com/login', width: 'phone', open: place.open }),
}))

const task = { id: 't1' } as Task
const note = (over: Record<string, unknown> = {}) => ({
  id: 'n1',
  page_url: 'https://staging.example.com/cart',
  width: 'tablet',
  text: 'The button is cut off.',
  author: { id: 1, name: 'Ada', initials: 'A', avatar_url: '' },
  state: 'open',
  moved_by: null,
  moved_at: null,
  created_at: '2026-11-15T10:00:00Z',
  ...over,
})

describe('DesignNotesPanel', () => {
  beforeEach(() => {
    review.current = { can_review: true, notes: [] }
    write.mockReset()
    move.mockReset()
    place.open.mockReset()
  })

  it('should take the frame to the page a note was written on, at its width', async () => {
    review.current = { can_review: true, notes: [note()] }
    render(<DesignNotesPanel target={taskTarget(task.id)} switcher={(end) => end} />)

    await userEvent.click(screen.getByRole('button', { name: /\/cart · Tablet/ }))

    expect(place.open).toHaveBeenCalledWith('https://staging.example.com/cart', 'tablet')
  })

  it('should group fixed notes to confirm above open ones, and fold the resolved away', async () => {
    review.current = {
      can_review: true,
      notes: [
        note(),
        note({ id: 'n2', text: 'Spacing.', state: 'addressed', moved_at: '2026-11-15T11:00:00Z' }),
        note({ id: 'n3', text: 'Old one.', state: 'resolved', moved_at: '2026-11-15T11:00:00Z' }),
      ],
    }
    render(<DesignNotesPanel target={taskTarget(task.id)} switcher={(end) => end} />)

    expect(screen.getAllByRole('button', { expanded: true }).map((band) => band.textContent)).toEqual([
      'To confirm1',
      'Open1',
    ])
    await userEvent.hover(screen.getByText('Spacing.'))
    expect(await screen.findByText(/moved by the agent/, {}, { timeout: 3000 })).toBeInTheDocument()
    const resolved = screen.getByRole('button', { name: 'Resolved 1' })
    expect(resolved).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(resolved)
    expect(resolved).toHaveAttribute('aria-expanded', 'true')
    await waitFor(() => expect(screen.getByText('Old one.')).toBeVisible())

    await userEvent.click(screen.getByRole('button', { name: 'Not fixed' }))
    expect(move).toHaveBeenCalledWith({ noteId: 'n2', state: 'open' })
  })

  it('should resolve an open note', async () => {
    review.current = { can_review: true, notes: [note()] }
    render(<DesignNotesPanel target={taskTarget(task.id)} switcher={(end) => end} />)

    await userEvent.click(screen.getByRole('button', { name: 'Resolve' }))

    expect(move).toHaveBeenCalledWith({ noteId: 'n1', state: 'resolved' })
  })

  it('should mark a note that has a screenshot, and offer drawing on it again from the note', async () => {
    review.current = {
      can_review: true,
      notes: [note({ picture_url: 'https://cdn/drawn.png', source_url: 'https://cdn/shot.png' })],
    }
    render(<DesignNotesPanel target={taskTarget(task.id)} switcher={(end) => end} />)

    expect(screen.getByRole('img', { name: 'Has a screenshot' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /The button is cut off/ }))
    expect(within(await screen.findByRole('dialog')).getByRole('button', { name: /Draw on/ })).toBeInTheDocument()
  })

  it('should open a note whole from its card, its screenshot large, and that whole in the viewer', async () => {
    review.current = {
      can_review: true,
      notes: [note({ text: 'A long note.\nWith a second line.', picture_url: 'https://cdn/drawn.png' })],
    }
    render(<DesignNotesPanel target={taskTarget(task.id)} switcher={(end) => end} />)

    await userEvent.click(screen.getByRole('button', { name: /A long note/ }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/With a second line/)).toBeInTheDocument()
    expect(within(dialog).getByText('Ada', { exact: false })).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'View the screenshot' }))
    const viewers = await screen.findAllByRole('dialog')
    expect(viewers.at(-1)?.querySelector('img')).toHaveAttribute('src', 'https://cdn/drawn.png')
  })

  it('should close the note when it is resolved from it', async () => {
    review.current = { can_review: true, notes: [note()] }
    render(<DesignNotesPanel target={taskTarget(task.id)} switcher={(end) => end} />)

    await userEvent.click(screen.getByRole('button', { name: /The button is cut off/ }))
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Resolve' }))

    expect(move).toHaveBeenCalledWith({ noteId: 'n1', state: 'resolved' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('should say how the notes not yet resolved stand, beside sending the open ones on', () => {
    review.current = {
      can_review: true,
      notes: [
        note(),
        note({ id: 'n2', state: 'addressed' }),
        note({ id: 'n3', state: 'resolved' }),
        note({ id: 'n4', state: 'resolved' }),
      ],
    }
    render(<DesignNotesPanel target={taskTarget(task.id)} switcher={(end) => end} />)

    expect(screen.getByText('1 open')).toBeInTheDocument()
    expect(screen.getByText('1 to confirm')).toBeInTheDocument()
  })

  it('should let an open note be dragged onto the chat, where the reader can chat', () => {
    review.current = { can_review: true, notes: [note()] }
    render(
      <DesignNotesChatContext.Provider
        value={{ teammate: { name: 'Maya', avatarUrl: null }, attach: vi.fn(), fixPreview: vi.fn() }}
      >
        <DesignNotesPanel target={taskTarget(task.id)} switcher={(end) => end} />
      </DesignNotesChatContext.Provider>,
    )
    const setData = vi.fn()

    fireEvent.dragStart(screen.getByText('The button is cut off.'), { dataTransfer: { setData, effectAllowed: 'all' } })

    expect(setData).toHaveBeenCalledWith('application/x-blacksmith-design-note', 'n1')
  })

  it("should pass the open notes, or one of them, to the teammate's chat", async () => {
    const attach = vi.fn()
    review.current = { can_review: true, notes: [note(), note({ id: 'n2', state: 'addressed' }), note({ id: 'n3' })] }
    render(
      <DesignNotesChatContext.Provider
        value={{ teammate: { name: 'Maya', avatarUrl: null }, attach, fixPreview: vi.fn() }}
      >
        <DesignNotesPanel target={taskTarget(task.id)} switcher={(end) => end} />
      </DesignNotesChatContext.Provider>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Send 2 open notes to Maya' }))
    expect(attach).toHaveBeenLastCalledWith(['n1', 'n3'])

    await userEvent.click(screen.getAllByRole('button', { name: 'Add to chat with Maya' })[0]!)
    expect(attach).toHaveBeenLastCalledWith(['n1'])
  })

  it('should offer nothing to send where the reader cannot chat', () => {
    review.current = { can_review: true, notes: [note()] }
    render(<DesignNotesPanel target={taskTarget(task.id)} switcher={(end) => end} />)

    expect(screen.queryByRole('button', { name: /^Send/ })).toBeNull()
  })

  it('should only show the notes to someone who cannot review', () => {
    review.current = { can_review: false, notes: [note()] }
    render(<DesignNotesPanel target={taskTarget(task.id)} switcher={(end) => end} />)

    expect(screen.getByText('The button is cut off.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Resolve' })).toBeNull()
  })
})
