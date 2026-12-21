import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useNewChatsStore } from '@/stores/new-chats/new-chats-store'
import { usePlainChats } from '../hooks/use-plain-chats'

const api = vi.hoisted(() => ({
  chats: [] as { id: string }[],
  isLoading: false,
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
  useDeleteProjectChat: () => ({ remove: api.remove, isPending: false }),
}))

describe('usePlainChats', () => {
  beforeEach(() => {
    localStorage.clear()
    useNewChatsStore.setState({ chats: {} })
    api.chats = []
    api.isLoading = false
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

  it('should show a new chat once the panel opens on a project with none', () => {
    const { result, rerender } = renderHook(({ isOpen }) => usePlainChats('p1', isOpen), {
      initialProps: { isOpen: false },
    })
    expect(result.current.chat).toBeNull()

    rerender({ isOpen: true })

    expect(result.current.chat?.id).toEqual(expect.any(String))
  })

  it('should wait for the chats to load before showing a new one', () => {
    api.isLoading = true
    const { result } = renderHook(() => usePlainChats('p1', true))

    expect(result.current.chat).toBeNull()
  })

  it('should turn to the same new chat however often a new one is asked for', () => {
    api.chats = [{ id: 'c-1' }]
    const { result, rerender } = renderHook(() => usePlainChats('p1', true))

    act(() => result.current.startNew())
    rerender()
    const fresh = result.current.chat?.id
    act(() => result.current.startNew())
    rerender()

    expect(fresh).not.toBe('c-1')
    expect(result.current.chat?.id).toBe(fresh)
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
