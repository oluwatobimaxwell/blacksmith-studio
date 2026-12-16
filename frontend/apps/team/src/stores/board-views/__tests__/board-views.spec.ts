import { describe, expect, it } from 'vitest'
import { boardViewActions } from '@/stores'

describe('board views', () => {
  it('should have no view for a board never opened, then the one it was left at', () => {
    expect(boardViewActions.of('board-1')).toBeUndefined()

    boardViewActions.keep('board-1', { x: -120, y: 40, zoom: 0.5 })
    boardViewActions.keep('board-2', { x: 0, y: 0, zoom: 2 })

    expect(boardViewActions.of('board-1')).toEqual({ x: -120, y: 40, zoom: 0.5 })
    expect(boardViewActions.of('board-2')).toEqual({ x: 0, y: 0, zoom: 2 })
  })
})
