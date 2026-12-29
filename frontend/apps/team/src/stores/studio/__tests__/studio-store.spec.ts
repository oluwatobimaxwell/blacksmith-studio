import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { studioActions } from '../studio-actions'
import { studioStorage, useStudioStore } from '../studio-store'
import { useStudioView } from '../use-studio-view'

// Nothing waits to be written from the store being put back before the test.
beforeEach(() => studioStorage.flush())

afterEach(() => {
  studioStorage.flush()
  vi.useRealTimers()
})

describe('the studio store', () => {
  it("should keep each chat's view apart, redrawing a reader only for the part it reads", () => {
    let renders = 0
    const { result } = renderHook(() => {
      renders += 1
      return useStudioView('s1', 'file')
    })

    act(() => studioActions.update('s1', { side: 'details' }))
    act(() => studioActions.update('s2', { file: 'b.py' }))
    expect(renders).toBe(1)

    act(() => studioActions.update('s1', { file: 'a.py' }))
    expect(result.current).toBe('a.py')
    expect(studioActions.get('s2')).toMatchObject({ file: 'b.py', page: '', width: 'desktop' })
  })

  it('should write down only where each chat was, once changes rest', () => {
    vi.useFakeTimers()

    studioActions.update('s1', { page: 'code', file: 'a.py', step: 'work:a' })
    vi.advanceTimersByTime(400)

    expect(JSON.parse(localStorage.getItem('studio:views') ?? '{}').state.views).toEqual({
      s1: { page: 'code', file: 'a.py' },
    })
  })

  it('should put a chat changed after the others, so the ones shown longest ago are let go first', () => {
    studioActions.update('s3', { page: 'code' })
    studioActions.update('s4', { page: 'code' })
    studioActions.update('s3', { file: 'c.py' })

    const order = Object.keys(useStudioStore.getState().views)

    expect(order.indexOf('s4')).toBeLessThan(order.indexOf('s3'))
    expect(order[order.length - 1]).toBe('s3')
  })
})
