import { describe, expect, it } from 'vitest'
import type { Message } from '@blacksmith/api'
import {
  MESSAGE_SENDER_IDS,
  agentSenderId,
  hasUserVisibleContent,
  humanSenderId,
  humanSendersFrom,
  toConversationMessages,
} from '../conversation'

function msg(over: Partial<Message> & Record<string, unknown>): Message {
  return {
    id: 'm',
    role: 'user',
    content_blocks: [{ type: 'text', text: 'hi' }],
    created_at: '2026-07-04T00:00:00Z',
    ...over,
  } as unknown as Message
}

describe('toConversationMessages sender attribution', () => {
  it("maps the viewer's own message to the 'me' sender", () => {
    const out = toConversationMessages([msg({ id: 'a', role: 'user', sender_user: 1 })], agentSenderId('adaeze'), 1)
    expect(out[0]?.senderId).toBe(MESSAGE_SENDER_IDS.user)
  })

  it("maps a teammate's message to their own human sender id", () => {
    const out = toConversationMessages([msg({ id: 'b', role: 'user', sender_user: 5 })], agentSenderId('adaeze'), 1)
    expect(out[0]?.senderId).toBe(humanSenderId(5))
  })

  it('maps legacy messages with no sender to the me sender', () => {
    const out = toConversationMessages([msg({ id: 'c', role: 'user', sender_user: null })], agentSenderId('adaeze'), 1)
    expect(out[0]?.senderId).toBe(MESSAGE_SENDER_IDS.user)
  })

  it('maps assistant messages to their agent id', () => {
    const out = toConversationMessages(
      [msg({ id: 'd', role: 'assistant', sender_agent_slug: 'lars' })],
      agentSenderId('adaeze'),
      1,
    )
    expect(out[0]?.senderId).toBe(agentSenderId('lars'))
  })
})

describe('toConversationMessages edit / unsend flags', () => {
  it('should flag an edited message', () => {
    const out = toConversationMessages(
      [msg({ id: 'a', sender_user: 1, edited_at: '2026-07-05T00:00:00Z' })],
      agentSenderId('adaeze'),
      1,
    )
    expect(out[0]?.isEdited).toBe(true)
    expect(out[0]?.isDeleted).toBe(false)
  })

  it('should flag an unsent message', () => {
    const out = toConversationMessages(
      [msg({ id: 'b', sender_user: 1, content_blocks: [], is_deleted: true })],
      agentSenderId('adaeze'),
      1,
    )
    expect(out[0]?.isDeleted).toBe(true)
  })

  it('should leave both flags false for an ordinary message', () => {
    const out = toConversationMessages([msg({ id: 'c', sender_user: 1 })], agentSenderId('adaeze'), 1)
    expect(out[0]?.isEdited).toBe(false)
    expect(out[0]?.isDeleted).toBe(false)
  })
})

describe('hasUserVisibleContent', () => {
  it('should keep an unsent (empty) message visible as a tombstone', () => {
    expect(
      hasUserVisibleContent({
        id: 'x',
        senderId: MESSAGE_SENDER_IDS.user,
        createdAt: '2026-07-05T00:00:00Z',
        contentBlocks: [],
        isDeleted: true,
      }),
    ).toBe(true)
  })

  it('should hide a genuinely empty message', () => {
    expect(
      hasUserVisibleContent({
        id: 'y',
        senderId: MESSAGE_SENDER_IDS.user,
        createdAt: '2026-07-05T00:00:00Z',
        contentBlocks: [],
      }),
    ).toBe(false)
  })

  const canvasTurn = (input: Record<string, unknown>) => ({
    id: 'c',
    senderId: 'agent:adaeze',
    createdAt: '2026-07-05T00:00:00Z',
    contentBlocks: [{ type: 'tool_use' as const, id: 'toolu_1', name: 'render_canvas', input }],
  })

  it('should keep a turn whose only content is a drawn view', () => {
    expect(hasUserVisibleContent(canvasTurn({ title: 'Dashboard', canvas_id: '42361110' }))).toBe(true)
  })

  it('should keep a turn whose view was refused, so the reader can retry', () => {
    expect(hasUserVisibleContent(canvasTurn({ title: 'Dashboard', error: 'inline the script' }))).toBe(true)
  })

  it('should keep a turn whose view is still being drawn', () => {
    expect(hasUserVisibleContent(canvasTurn({ title: 'Dashboard', drawing: true, progress: 'reading' }))).toBe(true)
  })

  it('should hide a turn whose view was a repeat the run already drew', () => {
    expect(hasUserVisibleContent(canvasTurn({ title: 'Dashboard', already_rendered: true }))).toBe(false)
  })
})

describe('humanSendersFrom', () => {
  it('collects distinct teammates excluding the viewer', () => {
    const senders = humanSendersFrom(
      [
        msg({ id: '1', sender_user: 1, sender: { id: 1, name: 'Me' } }),
        msg({ id: '2', sender_user: 5, sender: { id: 5, name: 'Ada' } }),
        msg({ id: '3', sender_user: 5, sender: { id: 5, name: 'Ada' } }),
      ],
      1,
    )
    expect(senders).toHaveLength(1)
    expect(senders[0]).toMatchObject({ id: 5, name: 'Ada' })
    expect(senders[0]?.id).toBe(5)
  })
})

describe('learning suggestions on a turn', () => {
  it('should ride on the message the way attachments do', () => {
    const message = toConversationMessages(
      [
        {
          id: 'm1',
          role: 'assistant',
          content_blocks: [{ type: 'text', text: 'that is the replay' }],
          created_at: '2026-08-28T00:00:00Z',
          learning_suggestions: [
            {
              id: 's1',
              label: 'Idempotency',
              reason: 'You said the second write wins.',
              topic_id: 't1',
              specialization: 'backend',
              resources: [],
            },
          ],
        },
      ] as never,
      'agent:tunde',
      undefined,
      (specialization, topicId) => `/learning/${specialization}/topics/${topicId}`,
    )[0]!

    expect(message.learningSuggestions).toEqual([
      {
        id: 's1',
        label: 'Idempotency',
        reason: 'You said the second write wins.',
        resources: [],
        // Resolved here so the kit carries a URL, not a callback.
        topicHref: '/learning/backend/topics/t1',
      },
    ])
  })

  it('should leave a turn that carries none undefined', () => {
    const message = toConversationMessages(
      [
        {
          id: 'm1',
          role: 'assistant',
          content_blocks: [],
          created_at: '2026-08-28T00:00:00Z',
        },
      ] as never,
      'agent:tunde',
    )[0]!

    expect(message.learningSuggestions).toBeUndefined()
  })
})

describe('a turn that is only a suggestion', () => {
  it('should stay in the thread so its card can render', () => {
    /* The turn that calls the tool is usually thinking plus a
       tool_use block and nothing else. Filtering it out takes the
       card with it, which is how a card the agent said was attached
       turned out to be invisible. */
    expect(
      hasUserVisibleContent({
        id: 'm1',
        senderId: 'agent:tunde',
        contentBlocks: [],
        createdAt: '2026-08-28T00:00:00Z',
        learningSuggestions: [{ id: 's1', label: 'React', reason: 'because', resources: [] }],
      }),
    ).toBe(true)
  })

  it('should still drop a turn with nothing on it at all', () => {
    expect(
      hasUserVisibleContent({
        id: 'm2',
        senderId: 'agent:tunde',
        contentBlocks: [],
        createdAt: '2026-08-28T00:00:00Z',
      }),
    ).toBe(false)
  })
})
