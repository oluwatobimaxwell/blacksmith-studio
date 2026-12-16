import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useLocalStorage } from '../use-local-storage'

describe('useLocalStorage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('should re-read when the key changes', () => {
    window.localStorage.setItem('draft:a', JSON.stringify('hello from A'))
    window.localStorage.setItem('draft:b', JSON.stringify('hello from B'))

    const { result, rerender } = renderHook(({ key }: { key: string }) => useLocalStorage(key, ''), {
      initialProps: { key: 'draft:a' },
    })
    expect(result.current[0]).toBe('hello from A')

    rerender({ key: 'draft:b' })
    expect(result.current[0]).toBe('hello from B')
  })

  it('should fall back to the initial value for an unwritten key', () => {
    window.localStorage.setItem('draft:a', JSON.stringify('hello from A'))

    const { result, rerender } = renderHook(({ key }: { key: string }) => useLocalStorage(key, ''), {
      initialProps: { key: 'draft:a' },
    })
    rerender({ key: 'draft:untouched' })

    expect(result.current[0]).toBe('')
  })

  it('should persist writes under the active key only', () => {
    const { result, rerender } = renderHook(({ key }: { key: string }) => useLocalStorage(key, ''), {
      initialProps: { key: 'draft:a' },
    })

    act(() => result.current[1]('typed into A'))
    rerender({ key: 'draft:b' })
    act(() => result.current[1]('typed into B'))

    expect(window.localStorage.getItem('draft:a')).toBe(JSON.stringify('typed into A'))
    expect(window.localStorage.getItem('draft:b')).toBe(JSON.stringify('typed into B'))
  })

  it('should keep state in memory when the key is null', () => {
    const { result } = renderHook(() => useLocalStorage(null, ''))

    act(() => result.current[1]('unsaved'))

    expect(result.current[0]).toBe('unsaved')
    expect(window.localStorage.length).toBe(0)
  })
})
