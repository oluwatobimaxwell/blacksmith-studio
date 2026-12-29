import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { attachmentActions } from '../attachment-actions'
import { attachmentsStorage, useAttachmentsStore } from '../attachments-store'
import { useAttachmentList } from '../use-attachment-list'
import { useAttachments } from '../use-attachments'

beforeEach(() => attachmentsStorage.flush())

afterEach(() => {
  attachmentActions.clear(['c1:docs', 'c1:logs', 'c2:docs'])
  attachmentsStorage.flush()
})

describe('attachments', () => {
  it('should keep each list apart, redrawing a reader only for its own list', () => {
    let renders = 0
    const { result } = renderHook(() => {
      renders += 1
      return useAttachments<{ key: string }>('c1:docs')
    })

    act(() => attachmentActions.update<{ key: string }>('c2:docs', () => [{ key: 'elsewhere' }]))
    expect(renders).toBe(1)

    act(() => attachmentActions.update<{ key: string }>('c1:docs', () => [{ key: 'a' }]))
    expect(result.current).toEqual([{ key: 'a' }])
  })

  it('should keep one added twice once, and let a change that changes nothing go', () => {
    const { result } = renderHook(() => useAttachmentList<{ key: string }>('c1:docs'))

    act(() => result.current.add([{ key: 'a' }, { key: 'b' }]))
    const was = useAttachmentsStore.getState()
    act(() => result.current.add([{ key: 'a' }]))
    act(() => result.current.remove('missing'))

    expect(result.current.items).toEqual([{ key: 'a' }, { key: 'b' }])
    expect(useAttachmentsStore.getState()).toBe(was)
  })

  it('should let several lists go at once, leaving no entry for them', () => {
    attachmentActions.update('c1:docs', () => ['a'])
    attachmentActions.update('c1:logs', () => ['b'])
    attachmentActions.update('c2:docs', () => ['c'])

    attachmentActions.clear(['c1:docs', 'c1:logs'])

    expect(useAttachmentsStore.getState().lists).toEqual({ 'c2:docs': ['c'] })
  })

  it('should keep the changes of a list the same while its id is', () => {
    const { result, rerender } = renderHook(() => useAttachmentList<{ key: string }>('c1:docs'))
    const { add, remove } = result.current

    rerender()

    expect(result.current.add).toBe(add)
    expect(result.current.remove).toBe(remove)
  })
})
