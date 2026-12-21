import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useGoToStudio } from '../hooks/use-go-to-studio'

const start = vi.fn()
const go = vi.fn()
const setDraft = vi.fn()

vi.mock('@/api/hooks/project-sessions', () => ({ useStartProjectSession: () => ({ start, isPending: false }) }))
vi.mock('@/stores', () => ({ useStudioGo: () => go, draftActions: { set: (...args: unknown[]) => setDraft(...args) } }))
vi.mock('@blacksmith/common/hooks', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFailureToast: () => () => vi.fn(),
}))

describe('useGoToStudio', () => {
  beforeEach(() => {
    start.mockClear()
    go.mockClear()
    setDraft.mockClear()
  })

  it('should start a studio chat that remembers the plain chat, leave the brief in its box, and open it', () => {
    const { result } = renderHook(() => useGoToStudio('p1', 'c-1'))

    act(() => result.current.go('Fix the refund button'))
    act(() => start.mock.calls[0]?.[1]?.onSuccess({ id: 's-3' }))

    expect(start.mock.calls[0]?.[0]).toEqual({ originChatId: 'c-1' })
    expect(setDraft).toHaveBeenCalledWith('s-3', 'Fix the refund button')
    expect(go).toHaveBeenCalledWith('s-3')
  })

  it('should leave the box empty when there is no brief', () => {
    const { result } = renderHook(() => useGoToStudio('p1', 'c-1'))

    act(() => result.current.go())
    act(() => start.mock.calls[0]?.[1]?.onSuccess({ id: 's-4' }))

    expect(setDraft).not.toHaveBeenCalled()
    expect(go).toHaveBeenCalledWith('s-4')
  })
})
