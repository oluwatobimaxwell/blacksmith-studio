import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@blacksmith/test-utils'
import { CANVAS_ESCAPE_MESSAGE } from './constants'
import { useCanvasEscape } from './use-canvas-escape'

function frameRef(contentWindow: unknown) {
  const ref = createRef<HTMLIFrameElement>()
  // @ts-expect-error — a stub is enough; only identity is compared.
  ref.current = { contentWindow }
  return ref
}

function post(source: unknown, data: unknown) {
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data, source: source as Window }))
  })
}

describe('useCanvasEscape', () => {
  it('should let the reader out of a canvas they are typing in', () => {
    /* Keys go to the focused document, so Escape never reaches the app
     * once the reader has clicked into the canvas. */
    const own = {}
    const onEscape = vi.fn()
    const ref = frameRef(own)
    renderHook(() => useCanvasEscape(ref, onEscape))
    post(own, { type: CANVAS_ESCAPE_MESSAGE })
    expect(onEscape).toHaveBeenCalledTimes(1)
  })

  it('should ignore an escape from any other frame', () => {
    const onEscape = vi.fn()
    const ref = frameRef({})
    renderHook(() => useCanvasEscape(ref, onEscape))
    post({}, { type: CANVAS_ESCAPE_MESSAGE })
    expect(onEscape).not.toHaveBeenCalled()
  })

  it('should ignore anything that is not the escape message', () => {
    const own = {}
    const onEscape = vi.fn()
    const ref = frameRef(own)
    renderHook(() => useCanvasEscape(ref, onEscape))
    post(own, { type: 'blacksmith:canvas-height', height: 400 })
    post(own, 'Escape')
    post(own, null)
    expect(onEscape).not.toHaveBeenCalled()
  })

  it('should call the handler the caller has now, not the one it mounted with', () => {
    /* The modal rebuilds its close callback on most renders; a stale
     * one would close nothing. */
    const own = {}
    const first = vi.fn()
    const second = vi.fn()
    const ref = frameRef(own)
    const { rerender } = renderHook(({ fn }: { fn: () => void }) => useCanvasEscape(ref, fn), {
      initialProps: { fn: first },
    })
    rerender({ fn: second })
    post(own, { type: CANVAS_ESCAPE_MESSAGE })
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
  })
})
