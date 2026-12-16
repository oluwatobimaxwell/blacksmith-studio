/**
 * What sits at the bottom of a thread, and when.
 *
 * A composer is an invitation to write. There are two ways for that
 * invitation to be wrong — nobody may write here at all, and nobody
 * should write here *yet* — and the thread answers them differently.
 */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Conversation } from './conversation'
import type { ConversationMessage } from '../types'

const PARTICIPANTS = {
  u1: { id: 'u1', name: 'Ada', kind: 'user' as const, avatarLabel: 'A' },
}

function message(): ConversationMessage {
  return {
    id: 'm1',
    senderId: 'u1',
    contentBlocks: [{ type: 'text', text: 'Because the check and the commit are two trips.' }],
    createdAt: new Date().toISOString(),
  } as ConversationMessage
}

function renderThread(over: Record<string, unknown> = {}) {
  return render(
    <Conversation messages={[message()]} currentUserId="u1" participants={PARTICIPANTS} onSend={() => {}} {...over} />,
  )
}

describe('Conversation', () => {
  it('should invite a reply on a thread that takes them', () => {
    renderThread()

    expect(screen.getByRole('textbox')).toBeInTheDocument()
  })

  it('should not show a composer nobody can type into', () => {
    // A greyed box in the place an invitation goes still reads as an
    // invitation, right up until the click that does nothing.
    renderThread({
      composerDisabled: true,
      composerDisabledReason: 'This is finished. You can still read it back.',
    })

    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('should say why there is nowhere to write', () => {
    renderThread({
      composerDisabled: true,
      composerDisabledReason: 'This is finished. You can still read it back.',
    })

    expect(screen.getByText(/This is finished/)).toBeInTheDocument()
  })

  it('should leave the empty state to explain itself', () => {
    // The composer is already withheld while the thread is empty, and
    // the empty state under it says what is coming. A second line
    // beneath that is one answer too many.
    renderThread({
      messages: [],
      hideComposerWhenEmpty: true,
      composerDisabled: true,
      composerDisabledReason: 'Getting things ready…',
      emptyState: <div>Lars is looking at your code</div>,
    })

    expect(screen.getByText('Lars is looking at your code')).toBeInTheDocument()
    expect(screen.queryByText('Getting things ready…')).toBeNull()
  })
})
