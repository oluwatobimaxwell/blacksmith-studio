import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import type { DragEndEvent } from '@dnd-kit/core'
import type { Task } from '@blacksmith/api'
import { isOverStudioPanel, useOpenStudioPanel, useStudioPanelTaskTarget } from '@/features/studio-panel'
import { useBoardPanelDrop } from '../use-board-panel-drop'

vi.mock('@/features/studio-panel', () => ({
  isOverStudioPanel: vi.fn(),
  useOpenStudioPanel: vi.fn(),
  useStudioPanelTaskTarget: vi.fn(),
}))

/** The board, 0 to 500 across: a pointer past 500 has left it. */
const board = {
  current: { getBoundingClientRect: () => ({ left: 0, right: 500, top: 0, bottom: 800 }) } as unknown as HTMLElement,
}
const target = { hover: vi.fn(), take: vi.fn() }
const open = vi.fn()
const tasks = [
  { id: 't-1', code: 'S1-001', title: 'Set up' },
  { id: 't-9', code: 'S1-009', title: 'Ship it' },
] as Task[]
const ended = (taskId = 't-1') => ({ active: { id: taskId } }) as unknown as DragEndEvent

/** The pointer moved to `x` across, as the browser reports it. */
function pointAt(x: number) {
  window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: 50 }))
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.mocked(useStudioPanelTaskTarget).mockReturnValue(target)
  vi.mocked(useOpenStudioPanel).mockReturnValue(open)
  vi.mocked(isOverStudioPanel).mockReturnValue(true)
})
afterEach(() => {
  vi.useRealTimers()
  vi.clearAllMocks()
})

describe('useBoardPanelDrop', () => {
  it('should leave a drag inside the board to the board, the panel as it is', () => {
    const { result } = renderHook(() => useBoardPanelDrop(board, tasks))

    pointAt(300)
    act(() => result.current.move())
    vi.runAllTimers()

    expect(open).not.toHaveBeenCalled()
    expect(target.hover).toHaveBeenLastCalledWith(false)
    expect(result.current.end(ended())).toBe(false)
    expect(target.take).not.toHaveBeenCalled()
  })

  it('should bring the panel out once the card leaves the board, show it over it, and stop the board scrolling', () => {
    const { result } = renderHook(() => useBoardPanelDrop(board, tasks))

    pointAt(700)
    act(() => result.current.move())
    vi.runAllTimers()

    expect(open).toHaveBeenCalledOnce()
    expect(isOverStudioPanel).toHaveBeenCalledWith(700, 50)
    expect([result.current.isOverPanel, result.current.isOutside]).toEqual([true, true])
  })

  it('should stop aiming the card at a lane outside the board', () => {
    const { result } = renderHook(() => useBoardPanelDrop(board, tasks))
    const args = { pointerCoordinates: { x: 700, y: 50 } } as never

    expect(result.current.collisionDetection(args)).toEqual([])
  })

  it('should hand the panel the ticket let go over it, keeping the card from flying back', () => {
    const { result } = renderHook(() => useBoardPanelDrop(board, tasks))
    pointAt(700)
    act(() => result.current.move())

    let taken = false
    act(() => {
      taken = result.current.end(ended('t-9'))
    })

    expect(taken).toBe(true)
    expect(target.take).toHaveBeenCalledWith({ id: 't-9', code: 'S1-009', title: 'Ship it' })
    expect(result.current.isOverPanel).toBe(true)
  })

  it('should do nothing on a page with no panel to take a ticket', () => {
    vi.mocked(useStudioPanelTaskTarget).mockReturnValue(null)
    const { result } = renderHook(() => useBoardPanelDrop(board, tasks))

    pointAt(700)
    act(() => result.current.move())
    vi.runAllTimers()

    expect(open).not.toHaveBeenCalled()
    expect(result.current.end(ended())).toBe(false)
  })
})
