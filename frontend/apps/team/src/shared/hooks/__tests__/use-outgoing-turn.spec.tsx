import type { ReactNode } from 'react'
import { http } from 'msw'
import { describe, expect, it } from 'vitest'
import { act, renderHook, TestProviders, waitFor } from '@blacksmith/test-utils'
import type { ConversationMessage } from '@blacksmith/ui-kit'
import { CONVERSATION_ID } from '@/__tests__/mocks/fixtures'
import { server } from '@/__tests__/mocks/server'
import { MESSAGE_SENDER_IDS, agentSenderId } from '@blacksmith/common'
import { useOutgoingTurn } from '@blacksmith/common/hooks/use-conversation-thread/hooks'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
const AGENT_SENDER_ID = agentSenderId('em')

const wrapper = ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>

function hangTheSend() {
  server.use(
    http.post(`${API_URL}/api/ai/conversations/:conversation_id/messages/`, () => new Promise<never>(() => {})),
  )
}

function hangTheRetry() {
  server.use(
    http.post(
      `${API_URL}/api/ai/conversations/:conversation_id/messages/:message_id/`,
      () => new Promise<never>(() => {}),
    ),
  )
}

function serverEcho(): ConversationMessage {
  return {
    id: 'server-user-1',
    senderId: MESSAGE_SENDER_IDS.user,
    createdAt: new Date(Date.now() + 1000).toISOString(),
    contentBlocks: [{ type: 'text', text: 'hi' }],
  }
}

function agentMessage(id: string, text: string, offsetMs: number): ConversationMessage {
  return {
    id,
    senderId: AGENT_SENDER_ID,
    createdAt: new Date(Date.now() + offsetMs).toISOString(),
    contentBlocks: [{ type: 'text', text }],
  }
}

function renderTurn(serverMessages: ConversationMessage[]) {
  return renderHook(
    ({ messages }: { messages: ConversationMessage[] }) =>
      useOutgoingTurn({
        conversationId: CONVERSATION_ID,
        serverMessages: messages,
        userSenderId: MESSAGE_SENDER_IDS.user,
        agentSenderId: AGENT_SENDER_ID,
        slugSet: new Set(['em']),
        isMultiAgent: false,
        hasAgentToAwait: true,
      }),
    { wrapper, initialProps: { messages: serverMessages } },
  )
}

describe('useOutgoingTurn', () => {
  it('should keep the agent pending bubble after the server echoes the user message', async () => {
    hangTheSend()
    const { result, rerender } = renderTurn([])

    act(() => {
      void result.current.onSend({ text: 'hi', attachments: [] })
    })

    await waitFor(() => expect(result.current.isSending).toBe(true))
    expect(result.current.ownTurn?.pendingAgent).not.toBeNull()

    rerender({ messages: [serverEcho()] })

    await waitFor(() => expect(result.current.ownTurn?.userMsg).toBeNull())
    expect(result.current.ownTurn?.pendingAgent).not.toBeNull()
    expect(result.current.isSending).toBe(true)
  })

  it('should keep the pending bubble while the agent posts more messages in the same run', async () => {
    hangTheSend()
    const { result, rerender } = renderTurn([])

    act(() => {
      void result.current.onSend({ text: 'hi', attachments: [] })
    })

    await waitFor(() => expect(result.current.isSending).toBe(true))

    rerender({
      messages: [serverEcho(), agentMessage('server-agent-1', 'Let me check the actual code.', 2000)],
    })
    await waitFor(() => expect(result.current.ownTurn?.userMsg).toBeNull())
    expect(result.current.ownTurn?.pendingAgent).not.toBeNull()

    rerender({
      messages: [
        serverEcho(),
        agentMessage('server-agent-1', 'Let me check the actual code.', 2000),
        agentMessage('server-agent-2', 'Checked. Two answers:', 3000),
      ],
    })

    expect(result.current.ownTurn?.pendingAgent).not.toBeNull()
    expect(result.current.isSending).toBe(true)
  })
})

describe('useOutgoingTurn retry', () => {
  it('should put up the same pending bubble a send does', async () => {
    // Retrying re-runs a turn, so it has to look like one — without
    // the waiting bubble the thread sits inert until the reply lands.
    hangTheRetry()
    const { result } = renderTurn([])

    act(() => {
      result.current.retryTurn?.('server-user-1')
    })

    await waitFor(() => expect(result.current.isSending).toBe(true))
    const pending = result.current.ownTurn?.pendingAgent
    expect(pending).not.toBeNull()
    expect(pending?.senderId).toBe(AGENT_SENDER_ID)
    expect(pending?.isPending).toBe(true)
    // The message is already on the server — no optimistic copy of it.
    expect(result.current.ownTurn?.userMsg).toBeNull()
  })

  it('should not offer a retry where no agent owes a reply', () => {
    const { result } = renderHook(
      () =>
        useOutgoingTurn({
          conversationId: CONVERSATION_ID,
          serverMessages: [],
          userSenderId: MESSAGE_SENDER_IDS.user,
          agentSenderId: AGENT_SENDER_ID,
          slugSet: new Set(),
          isMultiAgent: false,
          hasAgentToAwait: false,
        }),
      { wrapper },
    )

    expect(result.current.retryTurn).toBeUndefined()
  })
})
