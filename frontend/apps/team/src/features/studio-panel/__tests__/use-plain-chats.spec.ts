import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { usePlainChats } from '../hooks/use-plain-chats'

const api = vi.hoisted(() => ({
  chats: [] as { id: string }[],
  isLoading: false,
  start: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('@/api/hooks/project-chats', () => ({
  useProjectChats: () => ({
    chats: api.chats,
    isLoading: api.isLoading,
    hasMore: false,
    isLoadingMore: false,
    loadMore: () => {},
  }),
  useStartProjectChat: () => ({ start: api.start, isPending: false }),
  useDeleteProjectChat: () => ({ remove: api.remove, isPending: false }),
}))
vi.mock('@blacksmith/common/hooks', () => ({ useFailureToast: () => () => vi.fn() }))

describe('usePlainChats', () => {
  beforeEach(() => {
    localStorage.clear()
    api.chats = []
    api.isLoading = false
    api.start.mockClear()
    api.remove.mockClear()
  })

  it('should show the latest chat until another is picked, and remember the one picked', () => {
    api.chats = [{ id: 'c-2' }, { id: 'c-1' }]
    const { result, rerender } = renderHook(() => usePlainChats('p1', true))

    expect(result.current.chat?.id).toBe('c-2')
    act(() => result.current.select('c-1'))
    rerender()

    expect(result.current.chat?.id).toBe('c-1')
  })

  it('should start a first chat once the panel opens on a project with none, and only once', () => {
    const { rerender } = renderHook(({ isOpen }) => usePlainChats('p1', isOpen), { initialProps: { isOpen: false } })
    expect(api.start).not.toHaveBeenCalled()

    rerender({ isOpen: true })
    rerender({ isOpen: true })

    expect(api.start).toHaveBeenCalledTimes(1)
  })

  it('should wait for the chats to load before starting one', () => {
    api.isLoading = true
    renderHook(() => usePlainChats('p1', true))

    expect(api.start).not.toHaveBeenCalled()
  })

  it('should delete a chat only once confirmed, and go back to the latest when it was the one shown', () => {
    api.chats = [{ id: 'c-2' }, { id: 'c-1' }]
    const { result, rerender } = renderHook(() => usePlainChats('p1', true))
    act(() => result.current.select('c-1'))
    rerender()

    act(() => result.current.askToDelete('c-1'))
    expect(api.remove).not.toHaveBeenCalled()
    act(() => result.current.confirmDelete())
    act(() => api.remove.mock.calls[0]?.[1]?.onSuccess())
    api.chats = [{ id: 'c-2' }]
    rerender()

    expect(api.remove.mock.calls[0]?.[0]).toBe('c-1')
    expect(result.current.deleting).toBeNull()
    expect(result.current.chat?.id).toBe('c-2')
  })
})
