import { describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import type { DragEvent } from 'react'
import { useTaskToChat } from '@/api/hooks/project-sessions'
import { usePanelTaskDrop } from '../hooks/use-panel-task-drop'

const go = vi.fn()

vi.mock('@/api/hooks/project-sessions', () => ({ useTaskToChat: vi.fn() }))
vi.mock('@/stores', () => ({ useStudioGo: () => go }))
vi.mock('@blacksmith/common/hooks', () => ({ useFailureToast: () => () => vi.fn() }))
vi.mock('@blacksmith/common/queries/uploads', () => ({ useGrantedUpload: () => vi.fn() }))

const hand = vi.fn()

function dropOf(taskId: string) {
  return {
    preventDefault: vi.fn(),
    dataTransfer: { types: ['application/x-blacksmith-task'], getData: () => taskId, dropEffect: '' },
  } as unknown as DragEvent
}

describe('usePanelTaskDrop', () => {
  it('should hold a dropped ticket to confirm, and only then work it in a new studio chat the studio opens on', () => {
    vi.mocked(useTaskToChat).mockReturnValue({ hand, isPending: false })
    const open = vi.fn()
    const { result } = renderHook(() => usePanelTaskDrop('p1', open))

    act(() => result.current.handlers?.onDrop(dropOf('t-1')))
    expect(result.current.droppedId).toBe('t-1')
    expect(open).toHaveBeenCalled()
    expect(hand).not.toHaveBeenCalled()

    act(() => result.current.start({ text: 'Keep it small', attachments: [] }))
    act(() => hand.mock.calls[0]?.[3]?.onSuccess({ id: 's-7' }))

    expect(hand.mock.calls[0]?.slice(0, 3)).toEqual(['t-1', 'Keep it small', []])
    expect(go).toHaveBeenCalledWith('s-7')
    expect(result.current.droppedId).toBeNull()
  })

  it('should take another ticket dropped while one waits to be confirmed in its place', () => {
    vi.mocked(useTaskToChat).mockReturnValue({ hand, isPending: false })
    const { result } = renderHook(() => usePanelTaskDrop('p1', vi.fn()))

    act(() => result.current.handlers?.onDrop(dropOf('t-1')))
    act(() => result.current.handlers?.onDrop(dropOf('t-2')))

    expect(result.current.droppedId).toBe('t-2')
  })

  it('should let the person cancel a dropped ticket, starting nothing', () => {
    vi.mocked(useTaskToChat).mockReturnValue({ hand, isPending: false })
    hand.mockClear()
    const { result } = renderHook(() => usePanelTaskDrop('p1', vi.fn()))

    act(() => result.current.handlers?.onDrop(dropOf('t-1')))
    act(() => result.current.cancel())

    expect(result.current.droppedId).toBeNull()
    expect(hand).not.toHaveBeenCalled()
  })

  it('should take a ticket from a board drag through its target, showing it over the panel while it is held there', () => {
    vi.mocked(useTaskToChat).mockReturnValue({ hand, isPending: false })
    const open = vi.fn()
    const { result } = renderHook(() => usePanelTaskDrop('p1', open))

    act(() => result.current.target?.hover(true))
    expect(result.current.isOver).toBe(true)

    act(() => result.current.target?.take({ id: 't-4', code: 'S1-004', title: 'Show the version' }))
    expect(result.current.droppedId).toBe('t-4')
    expect(result.current.isOver).toBe(false)
    expect(open).toHaveBeenCalled()
  })
})
