import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useAutoGrowTextarea } from '../use-auto-grow-textarea'

/** A ResizeObserver whose callback the test calls itself. */
class FakeObserver {
  static last: FakeObserver | null = null
  constructor(public callback: () => void) {
    FakeObserver.last = this
  }
  observe() {}
  disconnect() {}
}

/** A textarea whose width and content height the test sets, since jsdom lays nothing out. */
function textarea(width: number, scrollHeight: number) {
  const el = document.createElement('textarea')
  Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => width })
  Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => scrollHeight })
  return {
    el,
    resize: (next: { width: number; scrollHeight: number }) => {
      width = next.width
      scrollHeight = next.scrollHeight
    },
  }
}

describe('useAutoGrowTextarea', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('should fit the content again once its width changes', () => {
    vi.stubGlobal('ResizeObserver', FakeObserver)
    const box = textarea(40, 200)
    renderHook(() => useAutoGrowTextarea({ ref: { current: box.el }, value: '', maxHeight: 400 }))
    expect(box.el.style.height).toBe('200px')

    box.resize({ width: 600, scrollHeight: 40 })
    FakeObserver.last!.callback()

    expect(box.el.style.height).toBe('40px')
  })

  it('should stop at the most it may grow to', () => {
    vi.stubGlobal('ResizeObserver', FakeObserver)
    const box = textarea(600, 900)
    renderHook(() => useAutoGrowTextarea({ ref: { current: box.el }, value: '', maxHeight: 400 }))

    expect(box.el.style.height).toBe('400px')
  })

  it('should grow without end when given no most', () => {
    vi.stubGlobal('ResizeObserver', FakeObserver)
    const box = textarea(600, 900)
    renderHook(() => useAutoGrowTextarea({ ref: { current: box.el }, value: '' }))

    expect(box.el.style.height).toBe('900px')
  })

  it('should leave the height alone when only the height changed', () => {
    vi.stubGlobal('ResizeObserver', FakeObserver)
    const box = textarea(600, 40)
    renderHook(() => useAutoGrowTextarea({ ref: { current: box.el }, value: '', maxHeight: 400 }))

    box.resize({ width: 600, scrollHeight: 90 })
    FakeObserver.last!.callback()

    expect(box.el.style.height).toBe('40px')
  })
})
