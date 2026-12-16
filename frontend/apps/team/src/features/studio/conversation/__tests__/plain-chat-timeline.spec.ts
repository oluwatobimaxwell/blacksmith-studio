import { describe, expect, it } from 'vitest'
import type { ConversationMessage } from '@blacksmith/ui-kit'
import { plainChatTimeline } from '../utils/plain-chat/plain-chat-timeline'
import { plainToolLine } from '../utils/plain-chat/plain-tool-line'

const ME = 'user:me'
const AGENT = 'agent:studio'
const at = (minute: number) => `2026-12-15T10:${String(minute).padStart(2, '0')}:00Z`
const said = (
  id: string,
  senderId: string,
  text: string,
  minute: number,
  over: Partial<ConversationMessage> = {},
): ConversationMessage => ({
  id,
  senderId,
  createdAt: at(minute),
  contentBlocks: [{ type: 'text', text }],
  ...over,
})
const options = {
  isPerson: (m: ConversationMessage) => m.senderId.startsWith('user:'),
  isCard: (tool: string) => tool === 'offer_studio',
}

describe('plainChatTimeline', () => {
  it('should draw a person message as a sent message and the agent reply after it as one turn', () => {
    const items = plainChatTimeline(
      [
        said('m1', ME, 'Where is login handled?', 1, { source: { sender_user: 7, sender: { name: 'Tobi' } } }),
        {
          id: 'a1',
          senderId: AGENT,
          createdAt: at(2),
          contentBlocks: [
            { type: 'tool_use', id: 't1', name: 'grep_files', input: { pattern: 'login' } },
            { type: 'tool_use', id: 't2', name: 'read_file', input: { path: 'auth/views.py' } },
          ],
        },
        {
          id: 'r1',
          senderId: ME,
          createdAt: at(2),
          contentBlocks: [{ type: 'tool_result', tool_use_id: 't1', content: 'x' }],
        },
        said('a2', AGENT, 'It is in `auth/views.py`.', 3),
      ],
      options,
    )
    expect(items.map((item) => item.type)).toEqual(['message', 'turn'])
    expect(items[0]).toMatchObject({
      type: 'message',
      message: { authorId: 7, authorName: 'Tobi', body: 'Where is login handled?', sentAt: at(1) },
    })
    const turn = items[1]!
    if (turn.type !== 'turn') throw new Error('expected a turn')
    expect(turn).toMatchObject({
      sourceId: 'a1',
      speaker: 'teammate',
      status: 'idle',
      isLive: false,
      at: at(2),
      isLatest: true,
    })
    expect(turn.blocks.map((block) => block.type)).toEqual(['work', 'prose'])
    const work = turn.blocks[0]!
    if (work.type !== 'work') throw new Error('expected work')
    expect(work.steps.map((step) => [step.kind, step.ref])).toEqual([
      ['search', 't1'],
      ['read', 't2'],
    ])
  })

  it('should draw an artifact call as its artifact and a card tool as its own card with what it came to', () => {
    const offer = { tool: 'offer_studio', ok: true, data: { brief: 'Add tests' } }
    const [turn] = plainChatTimeline(
      [
        {
          id: 'a1',
          senderId: AGENT,
          createdAt: at(1),
          toolCards: { t2: offer },
          contentBlocks: [
            { type: 'tool_use', id: 't1', name: 'write_document', input: { title: 'Login notes' } },
            { type: 'tool_use', id: 't2', name: 'offer_studio', input: { brief: 'Add tests' } },
          ],
        },
      ],
      options,
    )
    if (turn?.type !== 'turn') throw new Error('expected a turn')
    expect(turn.blocks).toMatchObject([
      { type: 'artifact', ref: 't1', step: { tool: 'write_document', title: 'Login notes', documentId: '' } },
      { type: 'card', call: { id: 't2', name: 'offer_studio' }, message: { toolCards: { t2: offer } } },
    ])
  })

  it('should give an artifact call what it answered once its result is back, and nothing until then', () => {
    const call = { type: 'tool_use' as const, id: 't1', name: 'write_document', input: { title: 'Notes' } }
    const asked = { id: 'a1', senderId: AGENT, createdAt: at(1), contentBlocks: [call] }
    const answered = {
      id: 'r1',
      senderId: ME,
      createdAt: at(1),
      contentBlocks: [{ type: 'tool_result' as const, tool_use_id: 't1', content: 'Saved doc-9' }],
    }
    const [waiting] = plainChatTimeline([asked], options)
    const [done] = plainChatTimeline([asked, answered], options)
    expect(waiting).toMatchObject({ blocks: [{ type: 'artifact', answer: null }] })
    expect(done).toMatchObject({ blocks: [{ type: 'artifact', answer: 'Saved doc-9' }] })
  })

  it('should show a person message that did not go as not sent, with why', () => {
    const [item] = plainChatTimeline(
      [said('m1', ME, 'Hello', 1, { isFailed: true, failureReason: 'Top up to keep chatting.' })],
      options,
    )
    expect(item).toMatchObject({
      type: 'pending',
      pending: { key: 'm1', body: 'Hello', status: 'failed', error: 'Top up to keep chatting.' },
    })
  })

  it('should make a reply still being written a reply under way, typing its words', () => {
    const [, turn] = plainChatTimeline(
      [said('m1', ME, 'Hi', 1), said('live-1', AGENT, 'Looking', 2, { isPending: true })],
      options,
    )
    expect(turn).toMatchObject({
      type: 'turn',
      status: 'replying',
      blocks: [{ type: 'prose', text: 'Looking', isTyping: true }],
    })
  })

  it('should keep the replies to separate messages as separate turns', () => {
    const items = plainChatTimeline(
      [said('a1', AGENT, 'One', 1), said('m1', ME, 'Two', 2), said('a2', AGENT, 'Three', 3)],
      options,
    )
    expect(items.map((item) => (item.type === 'turn' ? item.sourceId : item.type))).toEqual(['a1', 'message', 'a2'])
  })
})

describe('plainToolLine', () => {
  it('should word code tools as a code chat does and name any other tool', () => {
    expect(plainToolLine('read_file', { path: 'a.py' })).toBe('Reading `a.py`')
    expect(plainToolLine('deploy_log', {})).toBe('Used `deploy log`')
  })
})
