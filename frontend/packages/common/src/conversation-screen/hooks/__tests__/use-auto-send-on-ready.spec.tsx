import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@blacksmith/test-utils'
import { useAutoSendOnReady } from '../use-auto-send-on-ready'

interface Props {
  text: string | undefined
  conversationId: string | null
}

function renderAutoSend(send: () => void, initial: Props) {
  return renderHook(
    ({ text, conversationId }: Props) => useAutoSendOnReady({ text, conversationId, isReady: true, send }),
    { initialProps: initial },
  )
}

describe('useAutoSendOnReady', () => {
  it('should send once the thread is ready', () => {
    const send = vi.fn()
    renderAutoSend(send, { text: 'how did I do?', conversationId: 'convo-a' })

    expect(send).toHaveBeenCalledExactlyOnceWith('how did I do?')
  })

  it('should still send a fresh message in the next conversation', () => {
    const send = vi.fn()
    const { rerender } = renderAutoSend(send, {
      text: 'how did I do?',
      conversationId: 'convo-a',
    })

    rerender({ text: 'teach me hoisting', conversationId: 'convo-b' })

    expect(send).toHaveBeenCalledTimes(2)
    expect(send).toHaveBeenLastCalledWith('teach me hoisting')
  })

  it('should wait for the conversation to resolve', () => {
    const send = vi.fn()
    const { rerender } = renderAutoSend(send, {
      text: 'how did I do?',
      conversationId: null,
    })
    expect(send).not.toHaveBeenCalled()

    rerender({ text: 'how did I do?', conversationId: 'convo-a' })

    expect(send).toHaveBeenCalledExactlyOnceWith('how did I do?')
  })
})
