import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@blacksmith/test-utils'
import { useAskParam } from '../use-ask-param'
import { useAutoSendOnReady } from '../use-auto-send-on-ready'

/**
 * Mirrors how `useConversationScreen` wires the two hooks together —
 * the handover only misbehaves in the composition, so testing either
 * half alone would miss it.
 */
function useAskHandover(conversationId: string | null, send: () => void) {
  const [ask, consumeAsk] = useAskParam()
  useAutoSendOnReady({
    text: ask,
    conversationId,
    isReady: true,
    send,
    onSent: consumeAsk,
  })
  return ask
}

function renderHandover(send: () => void, initialConversationId: string) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={['/teammate/adaeze?ask=how%20did%20I%20do%3F']}>{children}</MemoryRouter>
  )
  return renderHook(({ conversationId }: { conversationId: string }) => useAskHandover(conversationId, send), {
    wrapper,
    initialProps: { conversationId: initialConversationId },
  })
}

describe('ask handover', () => {
  it('should send the question to the agent it was addressed to', () => {
    const send = vi.fn()
    renderHandover(send, 'convo-adaeze')

    expect(send).toHaveBeenCalledExactlyOnceWith('how did I do?')
  })

  it('should not re-send the question to the next agent', () => {
    const send = vi.fn()
    const { rerender } = renderHandover(send, 'convo-adaeze')
    expect(send).toHaveBeenCalledTimes(1)

    // Same route, different teammate — the component survives, so an
    // un-retired message would follow the user into the next thread.
    rerender({ conversationId: 'convo-tunde' })

    expect(send).toHaveBeenCalledTimes(1)
  })
})
