import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useThinkingLine } from '../hooks/use-thinking-line'

describe('useThinkingLine', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('should start by saying they are thinking, then move on, and come back round', () => {
    const { result } = renderHook(() => useThinkingLine('Adaeze'))
    expect(result.current).toBe('Adaeze is thinking')

    act(() => vi.advanceTimersByTime(3500))
    expect(result.current).toBe('Adaeze is looking into it')

    act(() => vi.advanceTimersByTime(3500 * 2))
    expect(result.current).toBe('Adaeze is thinking')
  })
})
