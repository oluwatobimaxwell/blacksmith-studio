import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { draftsStorage } from '../drafts-store'
import { draftActions } from '../draft-actions'
import { useDraft } from '../use-draft'

// Nothing waits to be written from the store being put back before the test.
beforeEach(() => draftsStorage.flush())

afterEach(() => {
  draftActions.set('c1', '')
  draftActions.set('c2', '')
  draftsStorage.flush()
  vi.useRealTimers()
})

describe('drafts', () => {
  it("should keep each chat's draft apart, redrawing a reader only for its own chat", () => {
    let renders = 0
    const { result } = renderHook(() => {
      renders += 1
      return useDraft('c1')
    })

    act(() => draftActions.set('c2', 'Elsewhere'))
    expect(renders).toBe(1)

    act(() => draftActions.set('c1', 'Hey'))
    expect(result.current).toBe('Hey')
    expect(draftActions.get('c2')).toBe('Elsewhere')
  })

  it('should write the drafts down once typing rests, and leave no entry for a chat cleared', () => {
    vi.useFakeTimers()

    draftActions.set('c1', 'H')
    draftActions.set('c1', 'Hi')
    expect(JSON.parse(localStorage.getItem('studio:drafts') ?? '{}').state?.drafts?.c1).not.toBe('Hi')
    vi.advanceTimersByTime(400)
    expect(JSON.parse(localStorage.getItem('studio:drafts') ?? '{}').state.drafts).toEqual({ c1: 'Hi' })

    draftActions.set('c1', '')
    draftsStorage.flush()
    expect(JSON.parse(localStorage.getItem('studio:drafts') ?? '{}').state.drafts).toEqual({})
  })
})
