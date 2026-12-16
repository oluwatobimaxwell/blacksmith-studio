import { describe, expect, it } from 'vitest'
import { drawStroke } from '../elements/stroke/draw-stroke'
import type { StrokeElement } from '../elements/stroke/stroke-element'
import { strokeBounds, strokeResized } from '../elements/stroke/stroke-points'
import { strokeDefinition } from '../elements/stroke/stroke-definition'
import { registerElements } from '../elements/register-elements'
import { EMPTY_BOARD } from '../model/board-document'
import { createBoardStore } from '../store/create-board-store'

registerElements()

const at = (x: number, y: number) => ({ point: { x, y }, screen: { x, y }, shift: false })
const line: StrokeElement = { id: 's', type: 'stroke', x: 10, y: 10, points: [0, 0, 100, 0, 100, 50] }

describe('the pen', () => {
  it('should draw a line that follows the pointer, kept as one undo step', () => {
    const store = createBoardStore(EMPTY_BOARD)
    const gesture = drawStroke(store, { x: 0, y: 0 })
    gesture.move(at(20, 0))
    gesture.move(at(20, 30))
    gesture.end(at(20, 30))
    const [stroke] = Object.values(store.getState().board.elements) as unknown as StrokeElement[]
    expect(stroke!.points).toEqual([0, 0, 20, 0, 20, 30])
    store.getState().undo()
    expect(store.getState().board.order).toEqual([])
  })

  it('should keep the pen in hand after a line is drawn', () => {
    const store = createBoardStore(EMPTY_BOARD)
    store.getState().setTool('make:stroke')
    drawStroke(store, { x: 0, y: 0 }).end(at(0, 0))
    expect(store.getState().tool).toBe('make:stroke')
  })

  it('should be picked by the line itself, not the empty room inside its box', () => {
    expect(strokeDefinition.hit!(line, { x: 60, y: 12 }, EMPTY_BOARD)).toBe(true)
    expect(strokeDefinition.hit!(line, { x: 40, y: 50 }, EMPTY_BOARD)).toBe(false)
  })

  it('should scale its points when it is resized', () => {
    const box = strokeBounds(line)
    const resized = strokeResized(line, { ...box, w: box.w * 2 })
    expect(strokeBounds(resized).w).toBeCloseTo(box.w * 2)
    expect(strokeBounds(resized).h).toBeCloseTo(box.h)
  })
})
