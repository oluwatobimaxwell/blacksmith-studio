import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useLocalStorage } from '../use-local-storage'
import { useSessionStorage } from '../use-session-storage'

describe('useSessionStorage', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
    window.localStorage.clear()
  })

  it('should persist to the session, not the local, area', () => {
    /** The whole reason both exist. A value written to the wrong area
     *  outlives the tab, which turns "not right now" into "never
     *  again". */
    const { result } = renderHook(() => useSessionStorage('seen', false))

    act(() => result.current[1](true))

    expect(window.sessionStorage.getItem('seen')).toBe('true')
    expect(window.localStorage.getItem('seen')).toBeNull()
  })

  it('should read a value the session already holds', () => {
    window.sessionStorage.setItem('seen', JSON.stringify(true))

    const { result } = renderHook(() => useSessionStorage('seen', false))

    expect(result.current[0]).toBe(true)
  })

  it('should not see what the local area holds under the same key', () => {
    window.localStorage.setItem('seen', JSON.stringify(true))

    const { result } = renderHook(() => useSessionStorage('seen', false))

    expect(result.current[0]).toBe(false)
  })

  it('should stay out of the way of the local hook', () => {
    /** Both are the same body now, so this is the test that the area
     *  is actually threaded through rather than defaulted. */
    const session = renderHook(() => useSessionStorage('shared', 'none'))
    const local = renderHook(() => useLocalStorage('shared', 'none'))

    act(() => session.result.current[1]('from session'))

    expect(window.sessionStorage.getItem('shared')).toBe('"from session"')
    expect(local.result.current[0]).toBe('none')
  })

  it('should behave like plain state when the key is null', () => {
    const { result } = renderHook(() => useSessionStorage(null, 'initial'))

    act(() => result.current[1]('changed'))

    expect(result.current[0]).toBe('changed')
    expect(window.sessionStorage.length).toBe(0)
  })

  it('should re-read when the key changes', () => {
    window.sessionStorage.setItem('a', JSON.stringify('A'))
    window.sessionStorage.setItem('b', JSON.stringify('B'))

    const { result, rerender } = renderHook(({ key }: { key: string }) => useSessionStorage(key, ''), {
      initialProps: { key: 'a' },
    })
    expect(result.current[0]).toBe('A')

    rerender({ key: 'b' })

    expect(result.current[0]).toBe('B')
  })
})
