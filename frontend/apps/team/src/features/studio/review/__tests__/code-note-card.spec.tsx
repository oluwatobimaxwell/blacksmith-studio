import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { CodeNote } from '@blacksmith/api'
import { CodeNoteCard } from '../components/code-review/code-note-card'
import { codeNoteHandlers } from '../utils/code-note-handlers'

const NOTE = {
  id: 'n1',
  path: 'src/api.py',
  start_line: 4,
  end_line: 6,
  side: 'new',
  quote: 'def get():',
  text: 'Say what failed.',
  author: { id: 2, name: 'Mo' },
  state: 'open',
  moved_by: null,
  moved_at: null,
  created_at: '2026-11-29T10:00:00Z',
  can_move: true,
} as unknown as CodeNote

function card(note: CodeNote, canChat: boolean) {
  const review = { move: vi.fn() }
  const chat = { teammate: { name: 'Maya', avatarUrl: null }, attachNotes: vi.fn() }
  render(<CodeNoteCard note={note} {...codeNoteHandlers(note, review, canChat ? chat : null)} />)
  return { review, chat }
}

describe('CodeNoteCard', () => {
  it('should show who wrote it and what it says', () => {
    card(NOTE, false)

    expect(screen.getByTitle('Mo')).toBeInTheDocument()
    expect(screen.getByText('Say what failed.')).toBeInTheDocument()
  })

  it('should let whoever may resolve it, and whoever chats pass it on', async () => {
    const { review, chat } = card(NOTE, true)

    await userEvent.click(screen.getByRole('button', { name: 'Resolve' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add to chat with Maya' }))

    expect(review.move).toHaveBeenCalledWith('n1', 'resolved')
    expect(chat.attachNotes).toHaveBeenCalledWith(['n1'])
  })

  it('should offer nothing to move to a reader who may not, nor passing on to one who does not chat', () => {
    card({ ...NOTE, can_move: false }, false)

    expect(screen.queryByRole('button', { name: 'Resolve' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add to chat with Maya' })).not.toBeInTheDocument()
  })

  it('should preview the whole comment, with the lines it quotes, while rested on', async () => {
    card(NOTE, false)

    await userEvent.hover(screen.getByText('Say what failed.'))

    expect(await screen.findByText('def get():', {}, { timeout: 3000 })).toBeInTheDocument()
  })

  it('should drag onto the chat whatever it stands at, where the reader chats', () => {
    card({ ...NOTE, state: 'resolved' } as CodeNote, true)

    expect(screen.getByText('Say what failed.').closest('[draggable="true"]')).not.toBeNull()
    expect(screen.queryByRole('button', { name: 'Add to chat with Maya' })).not.toBeInTheDocument()
  })
})
