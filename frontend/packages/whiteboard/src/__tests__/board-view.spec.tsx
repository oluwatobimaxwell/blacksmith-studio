import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useViewReport } from '../hooks/use-view-report'
import { EMPTY_BOARD } from '../model/board-document'
import { createBoardStore } from '../store/create-board-store'

describe('board view', () => {
  it('should open where it was left, or at its origin at full size', () => {
    const left = { x: 30, y: -10, zoom: 0.75 }
    expect(createBoardStore(EMPTY_BOARD, undefined, left).getState().view).toEqual(left)
    expect(createBoardStore(EMPTY_BOARD).getState().view).toEqual({ x: 0, y: 0, zoom: 1 })
  })

  it('should tell each view it moves to, and nothing else it changes', () => {
    const store = createBoardStore(EMPTY_BOARD)
    const onViewChange = vi.fn()
    renderHook(() => useViewReport(store, onViewChange))

    store.getState().setView({ x: 5, y: 6, zoom: 2 })
    store.getState().setHovered('anything')

    expect(onViewChange).toHaveBeenCalledTimes(1)
    expect(onViewChange).toHaveBeenCalledWith({ x: 5, y: 6, zoom: 2 })
  })
})
