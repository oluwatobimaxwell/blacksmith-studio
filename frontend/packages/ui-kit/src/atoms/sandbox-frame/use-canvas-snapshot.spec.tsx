import { createRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@blacksmith/test-utils'
import { CANVAS_SNAPSHOT_MESSAGE, CANVAS_SNAPSHOT_RESULT_MESSAGE, CANVAS_SNAPSHOT_TIMEOUT_MS } from './constants'
import { readSnapshot, useCanvasSnapshot } from './use-canvas-snapshot'

function frame() {
  const contentWindow = { postMessage: vi.fn() }
  const ref = createRef<HTMLIFrameElement>()
  // @ts-expect-error — a stub is enough; only identity and postMessage matter.
  ref.current = { contentWindow }
  return { ref, contentWindow }
}

function answer(source: unknown, data: Record<string, unknown>) {
  act(() => {
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { type: CANVAS_SNAPSHOT_RESULT_MESSAGE, ...data },
        source: source as Window,
      }),
    )
  })
}

const PNG = 'data:image/png;base64,iVBORw0KGgo='

describe('useCanvasSnapshot', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('should ask the frame, and only the frame, for its picture', () => {
    const { ref, contentWindow } = frame()
    const { result } = renderHook(() => useCanvasSnapshot(ref))

    act(() => {
      void result.current.capture().catch(() => {})
    })

    expect(contentWindow.postMessage).toHaveBeenCalledWith(
      { type: CANVAS_SNAPSHOT_MESSAGE, requestId: expect.any(String) },
      '*',
    )
    expect(result.current.isCapturing).toBe(true)
  })

  it('should hand back the picture the frame answers with', async () => {
    const { ref, contentWindow } = frame()
    const { result } = renderHook(() => useCanvasSnapshot(ref))
    let promise!: Promise<unknown>
    act(() => {
      promise = result.current.capture()
    })
    const { requestId } = contentWindow.postMessage.mock.calls[0]![0]

    answer(contentWindow, { requestId, ok: true, format: 'png', dataUrl: PNG, width: 900, height: 600 })

    await expect(promise).resolves.toEqual({
      dataUrl: PNG,
      format: 'png',
      width: 900,
      height: 600,
    })
    expect(result.current.isCapturing).toBe(false)
  })

  it('should ignore an answer from any other frame', async () => {
    const { ref, contentWindow } = frame()
    const { result } = renderHook(() => useCanvasSnapshot(ref))
    let promise!: Promise<unknown>
    act(() => {
      promise = result.current.capture()
    })
    const { requestId } = contentWindow.postMessage.mock.calls[0]![0]

    answer({}, { requestId, ok: true, format: 'png', dataUrl: PNG, width: 1, height: 1 })
    act(() => {
      vi.advanceTimersByTime(CANVAS_SNAPSHOT_TIMEOUT_MS + 1)
    })

    await expect(promise).rejects.toThrow('timeout')
  })

  it('should refuse a picture that is not one', async () => {
    /* The result goes on an anchor the reader will click, so a frame
     * that answers with anything but an image gets nothing saved. */
    const { ref, contentWindow } = frame()
    const { result } = renderHook(() => useCanvasSnapshot(ref))
    let promise!: Promise<unknown>
    act(() => {
      promise = result.current.capture()
    })
    const { requestId } = contentWindow.postMessage.mock.calls[0]![0]

    answer(contentWindow, { requestId, ok: true, format: 'png', dataUrl: 'javascript:alert(1)', width: 1, height: 1 })

    await expect(promise).rejects.toThrow('invalid')
  })

  it('should give up on a frame that never answers', async () => {
    const { ref } = frame()
    const { result } = renderHook(() => useCanvasSnapshot(ref))
    let promise!: Promise<unknown>
    act(() => {
      promise = result.current.capture()
    })

    act(() => {
      vi.advanceTimersByTime(CANVAS_SNAPSHOT_TIMEOUT_MS + 1)
    })

    await expect(promise).rejects.toThrow('timeout')
    expect(result.current.isCapturing).toBe(false)
  })
})

describe('readSnapshot', () => {
  it('should accept a png or an svg and nothing else', () => {
    expect(readSnapshot({ ok: true, format: 'png', dataUrl: PNG, width: 2, height: 2 })).not.toBeNull()
    expect(
      readSnapshot({
        ok: true,
        format: 'svg',
        dataUrl: 'data:image/svg+xml;charset=utf-8,%3Csvg',
        width: 2,
        height: 2,
      }),
    ).not.toBeNull()
    expect(
      readSnapshot({ ok: true, format: 'gif', dataUrl: 'data:image/gif;base64,AAA', width: 2, height: 2 }),
    ).toBeNull()
    expect(readSnapshot({ ok: true, format: 'png', dataUrl: 'data:text/html,<b>', width: 2, height: 2 })).toBeNull()
  })

  it('should refuse a refusal, and sizes that are not sizes', () => {
    expect(readSnapshot({ ok: false, reason: 'render' })).toBeNull()
    expect(readSnapshot({ ok: true, format: 'png', dataUrl: PNG, width: 0, height: 2 })).toBeNull()
    expect(readSnapshot({ ok: true, format: 'png', dataUrl: PNG, width: '9', height: 2 })).toBeNull()
  })
})
