import { describe, expect, it } from 'vitest'
import { arrowEnds } from '../elements/arrow/arrow-ends'
import { arrowPath } from '../elements/arrow/arrow-path'
import { arrowRoute } from '../elements/arrow/arrow-route'
import { drawArrow } from '../elements/arrow/draw-arrow'
import type { ArrowElement } from '../elements/arrow/arrow-element'
import { registerElements } from '../elements/register-elements'
import type { BoardDocument } from '../model/board-document'
import { crosses } from '../model/geometry'
import { createBoardStore } from '../store/create-board-store'

registerElements()

const shape = (id: string, x: number, y: number) => ({ id, type: 'shape', kind: 'rounded', x, y, w: 100, h: 60 })
const boardOf = (...elements: { id: string }[]): BoardDocument => ({
  v: 1,
  elements: Object.fromEntries(elements.map((element) => [element.id, element])) as BoardDocument['elements'],
  order: elements.map((element) => element.id),
})
const joining: ArrowElement = { id: 'r', type: 'arrow', x: 0, y: 0, end: { x: 0, y: 0 }, from: 'a', to: 'b' }

describe('arrows', () => {
  it('should leave and enter by the sides that face each other', () => {
    const [start, end] = arrowEnds(joining, boardOf(shape('a', 0, 0), shape('b', 300, 0)))
    expect(start).toEqual({ at: { x: 100, y: 30 }, side: 'right' })
    expect(end).toEqual({ at: { x: 300, y: 30 }, side: 'left' })
  })

  it('should run straight between boxes in a row, and in right angles between boxes that are not', () => {
    expect(arrowPath(joining, boardOf(shape('a', 0, 0), shape('b', 300, 0)))).toEqual([
      { x: 100, y: 30 },
      { x: 300, y: 30 },
    ])
    const bent = arrowRoute({ at: { x: 100, y: 30 }, side: 'right' }, { at: { x: 300, y: 230 }, side: 'left' })
    for (const [at, point] of bent.slice(1).entries()) {
      const before = bent[at]!
      expect(point.x === before.x || point.y === before.y).toBe(true)
    }
  })

  it('should go round a box between the two it joins rather than through it', () => {
    const board = boardOf(shape('a', 0, 0), shape('wall', 200, 0), shape('b', 400, 0), joining)
    const wall = { x: 200, y: 0, w: 100, h: 60 }
    const path = arrowPath(joining, board)
    for (const [at, point] of path.slice(1).entries()) expect(crosses(path[at]!, point, wall)).toBe(false)
  })

  it('should follow a box it joins when the box moves', () => {
    const store = createBoardStore(boardOf(shape('a', 0, 0), shape('b', 300, 0), joining))
    store.getState().change([shape('b', 300, 200)])
    const [, end] = arrowEnds(joining, store.getState().board)
    expect(end.at).toEqual({ x: 350, y: 200 })
  })

  it('should join what it is drawn onto, as one step, and draw nothing from a click', () => {
    const store = createBoardStore(boardOf(shape('a', 0, 0), shape('b', 300, 0)))
    const input = (x: number, y: number) => ({ point: { x, y }, screen: { x, y }, shift: false })
    const drawing = drawArrow(store, { x: 100, y: 30 }, { id: 'a', side: 'right' })
    drawing.move(input(350, 30))
    drawing.end(input(350, 30))
    const arrow = Object.values(store.getState().board.elements).find((element) => element.type === 'arrow')
    expect(arrow).toMatchObject({ from: 'a', fromSide: 'right', to: 'b' })
    store.getState().undo()
    expect(store.getState().board.order).toEqual(['a', 'b'])

    const click = drawArrow(store, { x: 600, y: 600 }, null)
    click.end(input(601, 600))
    expect(store.getState().board.order).toEqual(['a', 'b'])
  })

  it('should stay where it was when a box it joins is taken away', () => {
    const store = createBoardStore(boardOf(shape('a', 0, 0), shape('b', 300, 0), joining))
    store.getState().remove(['b'])
    const arrow = store.getState().board.elements.r as unknown as ArrowElement
    expect(arrow).toMatchObject({ from: 'a', to: undefined, end: { x: 300, y: 30 } })
  })
})
