import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useHeld } from '../use-held'

describe('useHeld', () => {
  it('should keep what was sent once the history lets it go', () => {
    const { result, rerender } = renderHook(({ value, key }) => useHeld(value, key), {
      initialProps: { value: 'the end' as string | null, key: 'r1:a' },
    })

    rerender({ value: null, key: 'r1:a' })

    expect(result.current).toBe('the end')
  })

  it('should not carry one step’s copy over to another', () => {
    const { result, rerender } = renderHook(({ value, key }) => useHeld(value, key), {
      initialProps: { value: 'the end' as string | null, key: 'r1:a' },
    })

    rerender({ value: null, key: 'r1:b' })

    expect(result.current).toBeNull()
  })
})
