import { describe, expect, it } from 'vitest'
import { panned, toBoard, toScreen, zoomedAt } from '../canvas/viewport'

describe('viewport', () => {
  const view = { x: 100, y: 50, zoom: 2 }

  it('should turn a screen point into a board point and back', () => {
    const board = toBoard(view, { x: 40, y: 20 })
    expect(board).toEqual({ x: 120, y: 60 })
    expect(toScreen(view, board)).toEqual({ x: 40, y: 20 })
  })

  it('should keep the board point under the pointer where it is when zooming', () => {
    const at = { x: 300, y: 200 }
    const zoomed = zoomedAt(view, at, 1.5)
    expect(toBoard(zoomed, at).x).toBeCloseTo(toBoard(view, at).x)
    expect(toBoard(zoomed, at).y).toBeCloseTo(toBoard(view, at).y)
  })

  it('should move the board with the pointer, in board units at the zoom', () => {
    expect(panned(view, 20, -10)).toEqual({ x: 90, y: 55, zoom: 2 })
  })
})
