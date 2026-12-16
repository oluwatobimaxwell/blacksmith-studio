import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@blacksmith/test-utils'
import {
  CANVAS_CHASE_LIMIT,
  CANVAS_HEIGHT_MESSAGE,
  CANVAS_MAX_HEIGHT,
  CANVAS_MESSAGE_BUDGET,
  CANVAS_MIN_HEIGHT,
} from './constants'
import { useCanvasHeight } from './use-canvas-height'

/** Stands in for a frame whose `contentWindow` we can name as a source. */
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

/** Heights are applied on an animation frame, so a test that reads the
 *  result straight after posting reads the frame before. */
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 24))
  })
}

function height(source: unknown, value: number) {
  post(source, { type: CANVAS_HEIGHT_MESSAGE, height: value })
}

/** A document chasing its own viewport: however tall the host makes it,
 *  it comes back asking for the shell's padding more. */
async function chaseViewport(source: unknown, from = 300, gap = 48) {
  let reported = from
  for (let round = 0; round <= CANVAS_CHASE_LIMIT + 1; round++) {
    height(source, reported)
    await settle()
    reported += gap
  }
}

describe('useCanvasHeight', () => {
  it('should accept a height from its own frame', async () => {
    const own = {}
    const { result } = renderHook(() => useCanvasHeight(frameRef(own)))
    height(own, 640)
    await settle()
    expect(result.current.height).toBe(640)
  })

  it('should ignore a height from any other frame', async () => {
    /* Otherwise one canvas could resize another. */
    const own = {}
    const { result } = renderHook(() => useCanvasHeight(frameRef(own)))
    height({}, 640)
    await settle()
    expect(result.current.height).toBeNull()
  })

  it('should ignore messages that are not the height message', async () => {
    const own = {}
    const { result } = renderHook(() => useCanvasHeight(frameRef(own)))
    post(own, { type: 'something-else', height: 640 })
    post(own, 'a bare string')
    post(own, null)
    await settle()
    expect(result.current.height).toBeNull()
  })

  it('should ignore a height that is not a finite number', async () => {
    const own = {}
    const { result } = renderHook(() => useCanvasHeight(frameRef(own)))
    post(own, { type: CANVAS_HEIGHT_MESSAGE, height: '900' })
    post(own, { type: CANVAS_HEIGHT_MESSAGE, height: Number.NaN })
    post(own, { type: CANVAS_HEIGHT_MESSAGE, height: Infinity })
    await settle()
    expect(result.current.height).toBeNull()
  })

  it('should clamp a height that would push the thread off the page', async () => {
    const own = {}
    const { result } = renderHook(() => useCanvasHeight(frameRef(own)))
    height(own, 999_999)
    await settle()
    expect(result.current.height).toBe(CANVAS_MAX_HEIGHT)
  })

  it('should clamp a height that would make the canvas invisible', async () => {
    const own = {}
    const { result } = renderHook(() => useCanvasHeight(frameRef(own)))
    height(own, -50)
    await settle()
    expect(result.current.height).toBe(CANVAS_MIN_HEIGHT)
  })

  it('should apply only the last of several heights in one frame', async () => {
    /* A document's own ResizeObserver fires again every time the host
     * acts on a report. Without coalescing, one resize is a render per
     * message rather than a render per frame. */
    const own = {}
    const { result } = renderHook(() => useCanvasHeight(frameRef(own)))
    height(own, 300)
    height(own, 400)
    height(own, 500)
    await settle()
    expect(result.current.height).toBe(500)
  })

  it('should ignore a change too small to be worth a re-render', async () => {
    const own = {}
    const { result } = renderHook(() => useCanvasHeight(frameRef(own)))
    height(own, 400)
    await settle()
    height(own, 401)
    await settle()
    expect(result.current.height).toBe(400)
  })

  it('should give up on a document that never settles on a height', async () => {
    /* The freeze this exists to prevent: a document sized against its
     * viewport asks to be taller than the host just made it, forever.
     * Measured at 79 rounds before the max-height clamp stopped it —
     * every one a re-render of the whole conversation. */
    const own = {}
    const { result } = renderHook(() => useCanvasHeight(frameRef(own)))
    await chaseViewport(own)
    expect(result.current.isViewportDriven).toBe(true)
    expect(result.current.height).toBeNull()

    // and it stays given up on, rather than being talked back into it
    height(own, 777)
    await settle()
    expect(result.current.height).toBeNull()
  })

  it('should keep measuring a canvas whose height moves for its own reasons', async () => {
    /* The regression the round-counting version of this guard had: a
     * canvas the reader keeps opening things in changes height often,
     * but never by the same amount twice, and must not be mistaken for
     * one chasing its own viewport. */
    const own = {}
    const { result } = renderHook(() => useCanvasHeight(frameRef(own)))
    for (const value of [300, 480, 505, 900, 640, 1200, 700, 1500]) {
      height(own, value)
      await settle()
    }
    expect(result.current.isViewportDriven).toBe(false)
    expect(result.current.height).toBe(1500)
  })

  it('should stop reading from a frame that floods it', async () => {
    /* A hostile canvas managed 300,000 messages in two seconds in
     * testing. The browser delivers them all; what must not happen is
     * one React update per message. */
    const own = {}
    const { result } = renderHook(() => useCanvasHeight(frameRef(own)))
    for (let i = 0; i < CANVAS_MESSAGE_BUDGET + 50; i++) {
      height(own, 200 + (i % 40) * 10)
    }
    await settle()
    height(own, 1234)
    await settle()
    expect(result.current.height).not.toBe(1234)
  })

  it('should start a replacement document over', async () => {
    /* A new canvas is not answerable for the last one's behaviour. */
    const own = {}
    const ref = frameRef(own)
    const { result, rerender } = renderHook(({ html }: { html: string }) => useCanvasHeight(ref, html), {
      initialProps: { html: '<p>one</p>' },
    })
    height(own, 500)
    await settle()
    expect(result.current.height).toBe(500)

    rerender({ html: '<p>two</p>' })
    expect(result.current.height).toBeNull()
    height(own, 700)
    await settle()
    expect(result.current.height).toBe(700)
  })
})
