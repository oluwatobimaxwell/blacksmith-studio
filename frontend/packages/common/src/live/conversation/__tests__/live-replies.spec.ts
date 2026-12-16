import { describe, expect, it } from 'vitest'
import type { ChannelMessage } from '../../../realtime'
import type { ConversationTypingEvent } from '../types'
import { liveReplies } from '../utils/live-replies'

function typing(runId: string, text: string, sender: number | null = null): ChannelMessage<ConversationTypingEvent> {
  return {
    channel: 'conv:c1',
    event: 'conversation_typing',
    sender,
    data: { action: 'typing', run_id: runId, agent_slug: 'adaeze', text },
  }
}

describe('liveReplies', () => {
  it('should show the latest text of a reply being written', () => {
    expect(liveReplies([typing('r1', 'Let'), typing('r1', 'Let me look')])).toEqual([
      { runId: 'r1', agentSlug: 'adaeze', text: 'Let me look' },
    ])
  })

  it('should put a reply away once it has been sent as a message', () => {
    expect(liveReplies([typing('r1', 'Let me look'), typing('r1', '')])).toEqual([])
  })

  it('should keep each run apart', () => {
    const replies = liveReplies([typing('r1', 'One'), typing('r2', 'Two'), typing('r1', '')])

    expect(replies.map((reply) => reply.text)).toEqual(['Two'])
  })

  it('should ignore what a participant sent pretending to be the agent', () => {
    expect(liveReplies([typing('r1', 'Fake', 7)])).toEqual([])
  })
})
