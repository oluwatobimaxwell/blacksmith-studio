import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useInnerSidebarState } from '../hooks/use-inner-sidebar-state'

afterEach(() => {
  window.localStorage.clear()
  vi.useRealTimers()
})

function folded(activeKey: string | null = 'home') {
  const hook = renderHook(() => useInnerSidebarState(activeKey))
  act(() => hook.result.current.toggle())
  return hook
}

describe('useInnerSidebarState', () => {
  it('should show nothing over the page while the sidebar is open, whatever the pointer rests on', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useInnerSidebarState('home'))

    act(() => result.current.hover('docs'))
    act(() => vi.advanceTimersByTime(200))

    expect([result.current.isPeeking, result.current.shownKey]).toEqual([false, 'home'])
  })

  it("should show a rail entry's page sidebar once the pointer rests on it, and none on a sweep past it", () => {
    vi.useFakeTimers()
    const { result } = folded()

    act(() => result.current.hover('docs'))
    act(() => vi.advanceTimersByTime(40))
    act(() => result.current.hover('sprints'))
    expect(result.current.isPeeking).toBe(false)
    act(() => vi.advanceTimersByTime(100))

    expect([result.current.isPeeking, result.current.shownKey, result.current.isPreviewing]).toEqual([
      true,
      'sprints',
      true,
    ])
  })

  it("should show the open page's own sidebar on its entry, and keep what is out when the pointer comes back to the rail", () => {
    vi.useFakeTimers()
    const { result } = folded()

    act(() => result.current.hover('home'))
    act(() => vi.advanceTimersByTime(100))
    expect([result.current.shownKey, result.current.isPreviewing]).toEqual(['home', false])

    act(() => result.current.hover('docs'))
    act(() => vi.advanceTimersByTime(100))
    act(() => result.current.hover(null))
    act(() => vi.advanceTimersByTime(100))
    expect(result.current.shownKey).toBe('docs')
  })

  it('should fold back a while after the pointer leaves, unless it reaches the sidebar first', () => {
    vi.useFakeTimers()
    const { result } = folded()
    act(() => result.current.hover('docs'))
    act(() => vi.advanceTimersByTime(100))

    act(() => result.current.unpeek())
    act(() => result.current.hold())
    act(() => vi.advanceTimersByTime(400))
    expect(result.current.isPeeking).toBe(true)

    act(() => result.current.unpeek())
    act(() => vi.advanceTimersByTime(300))
    expect(result.current.isPeeking).toBe(false)
  })

  it('should keep the sidebar open once a page is opened from the rail, showing that page', () => {
    vi.useFakeTimers()
    const { result } = folded()
    act(() => result.current.hover('docs'))
    act(() => vi.advanceTimersByTime(100))

    act(() => result.current.pin())

    expect([result.current.isCollapsed, result.current.isPeeking, result.current.shownKey]).toEqual([
      false,
      false,
      'home',
    ])
  })
})
