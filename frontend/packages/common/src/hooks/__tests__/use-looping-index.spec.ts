import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useLoopingIndex } from '../use-looping-index'

describe('useLoopingIndex', () => {
  it('should go back to the first after the last', () => {
    const { result } = renderHook(() => useLoopingIndex(3))

    act(() => result.current.goTo(2))
    act(() => result.current.next())

    expect(result.current.index).toBe(0)
  })

  it('should go round to the last before the first', () => {
    const { result } = renderHook(() => useLoopingIndex(3))

    act(() => result.current.prev())

    expect(result.current.index).toBe(2)
  })
})
