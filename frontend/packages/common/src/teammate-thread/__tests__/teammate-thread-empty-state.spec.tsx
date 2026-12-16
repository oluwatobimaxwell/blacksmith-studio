import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@blacksmith/test-utils'
import type { Agent } from '@blacksmith/api'
import { TeammateThreadEmptyState } from '../teammate-thread-empty-state'

const send = vi.fn()

vi.mock('../../conversation-screen', () => ({
  useConversationScreenContext: () => ({
    send,
    isSending: false,
    conversationId: 'convo-1',
  }),
}))

const ADAEZE = {
  slug: 'adaeze',
  name: 'Adaeze Okafor',
  role: 'Engineering Manager',
  avatar_url: '',
  intro:
    'Welcome in. Adaeze, EM. I\u2019ll mostly be the one keeping us ' +
    'aligned, and I\u2019ll be honest with you about where you are.',
} as Agent

const INTRO = 'Everything here stays with this sprint. Ask me what to ' + 'pick up next.'

const STARTERS = [
  'What should I pick up first?',
  'Are we on track to finish this sprint?',
  'Chart what is left in this sprint',
] as const

describe('TeammateThreadEmptyState', () => {
  it('should introduce the teammate rather than open on a blank column', () => {
    /* The same introduction the DM opens on, so a conversation started
     * from a sprint is recognisably the same product — and so the
     * teammate arrives as a person rather than as an empty box with a
     * cursor in it. */
    render(<TeammateThreadEmptyState agent={ADAEZE} intro={INTRO} starters={STARTERS} />)
    expect(screen.getByText('Adaeze Okafor')).toBeInTheDocument()
    expect(screen.getByText(/Engineering Manager/)).toBeInTheDocument()
  })

  it('should offer the openers the page gave it', () => {
    /* An apprentice who has just found a way to ask a senior a
     * question still has to think of the question, and that is where
     * most of them stop. */
    render(<TeammateThreadEmptyState agent={ADAEZE} intro={INTRO} starters={STARTERS} />)
    STARTERS.forEach((starter) => {
      expect(screen.getByText(starter)).toBeInTheDocument()
    })
  })

  it('should offer one that produces a drawing', () => {
    /* The thread can render a canvas and a text box gives no hint of
     * it, so one opener has to show that it can. */
    render(<TeammateThreadEmptyState agent={ADAEZE} intro={INTRO} starters={STARTERS} />)
    expect(screen.getByText(/^Chart /)).toBeInTheDocument()
  })

  it('should send the opener that was pressed', () => {
    send.mockClear()
    render(<TeammateThreadEmptyState agent={ADAEZE} intro={INTRO} starters={STARTERS} />)
    fireEvent.click(screen.getByText('Chart what is left in this sprint'))
    expect(send).toHaveBeenCalledWith('Chart what is left in this sprint')
  })

  it('should open on the work, not on the teammate introducing herself', () => {
    /* The agent record carries a first-meeting line — "Welcome in, I'll
     * mostly be the one keeping us aligned" — which is right in the DM
     * where you meet her and wrong in a panel opened off a sprint
     * board. There the reader already knows who she is and wants to
     * know what this thread is good for. */
    render(<TeammateThreadEmptyState agent={ADAEZE} intro={INTRO} starters={STARTERS} />)

    expect(screen.getByText(/stays with this sprint/)).toBeInTheDocument()
    expect(screen.queryByText(/Welcome in/)).toBeNull()
    expect(screen.queryByText(/keeping us aligned/)).toBeNull()
  })
})
