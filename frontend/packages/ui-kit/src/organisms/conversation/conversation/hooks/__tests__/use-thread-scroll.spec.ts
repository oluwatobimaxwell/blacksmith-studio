import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useThreadScroll } from '../use-thread-scroll'

const msgs = (...ids: string[]) => ids.map((id) => ({ id }))

function setup() {
  const scroller = { scrollTop: 0, scrollHeight: 0 }
  const scrollIntoView = vi.fn()
  const hook = renderHook(
    ({ messages }) => {
      const result = useThreadScroll(messages)
      // Stand-ins for the elements the thread renders.
      ;(result.scrollRef as { current: unknown }).current = scroller
      ;(result.bottomRef as { current: unknown }).current = { scrollIntoView }
      return result
    },
    { initialProps: { messages: msgs('b', 'c') } },
  )
  return { hook, scroller, scrollIntoView }
}

describe('useThreadScroll', () => {
  it('should scroll to a new message at the end', () => {
    const { hook, scrollIntoView } = setup()
    scrollIntoView.mockClear()

    hook.rerender({ messages: msgs('b', 'c', 'd') })

    expect(scrollIntoView).toHaveBeenCalled()
  })

  it('should keep the reader in place when older messages land at the top', () => {
    const { hook, scroller, scrollIntoView } = setup()
    scroller.scrollHeight = 1000
    hook.rerender({ messages: msgs('b', 'c') })
    scroller.scrollTop = 40
    scroller.scrollHeight = 1600
    scrollIntoView.mockClear()

    hook.rerender({ messages: msgs('a', 'b', 'c') })

    expect(scroller.scrollTop).toBe(640)
    expect(scrollIntoView).not.toHaveBeenCalled()
  })
})
