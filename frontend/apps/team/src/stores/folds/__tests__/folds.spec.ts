import { describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { foldActions, useFolded } from '@/stores'

describe('folds', () => {
  it('should start open, fold shut and open again', () => {
    const { result } = renderHook(() => useFolded('code'))
    expect(result.current).toBe(false)

    act(() => foldActions.toggle('code'))
    expect(result.current).toBe(true)

    act(() => foldActions.toggle('code'))
    expect(result.current).toBe(false)
  })
})
