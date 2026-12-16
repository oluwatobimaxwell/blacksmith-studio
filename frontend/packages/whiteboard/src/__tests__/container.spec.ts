import { describe, expect, it } from 'vitest'
import { registerElements } from '../elements/register-elements'
import type { BoardDocument } from '../model/board-document'
import { elementAt } from '../selection/hit-test'
import { createBoardStore } from '../store/create-board-store'
import { makeTool } from '../tools/make-tool'
import { moveGesture } from '../tools/move-gesture'

registerElements()

const group = { id: 'g', type: 'container', x: 0, y: 0, w: 400, h: 300, title: 'Server' }
const inside = { id: 'a', type: 'shape', kind: 'rounded', x: 50, y: 80, w: 100, h: 60 }
const outside = { id: 'b', type: 'shape', kind: 'rounded', x: 500, y: 80, w: 100, h: 60 }
const boardOf = (...elements: { id: string }[]): BoardDocument =>
  ({
    v: 1,
    elements: Object.fromEntries(elements.map((element) => [element.id, element])),
    order: elements.map((element) => element.id),
  }) as BoardDocument

describe('groups', () => {
  it('should be made behind everything already on the board', () => {
    const store = createBoardStore(boardOf(inside))
    makeTool('container').start(store, { point: { x: 100, y: 100 }, screen: { x: 0, y: 0 }, shift: false })
    const { order, elements } = store.getState().board
    expect(elements[order[0]!]!.type).toBe('container')
  })

  it('should carry what lies inside it when it moves, and leave the rest', () => {
    const store = createBoardStore(boardOf(group, inside, outside))
    store.getState().select(['g'])
    const gesture = moveGesture(store, { x: 10, y: 10 })
    gesture.move({ point: { x: 60, y: 110 }, screen: { x: 0, y: 0 }, shift: false })
    gesture.end?.({ point: { x: 60, y: 110 }, screen: { x: 0, y: 0 }, shift: false })
    const { elements } = store.getState().board
    expect(elements.g).toMatchObject({ x: 50, y: 100 })
    expect(elements.a).toMatchObject({ x: 100, y: 180 })
    expect(elements.b).toMatchObject({ x: 500, y: 80 })
  })

  it('should be picked by its title or edge, leaving empty room inside it free to press', () => {
    const board = boardOf(group)
    expect(elementAt(board, { x: 200, y: 20 })).toBe('g')
    expect(elementAt(board, { x: 2, y: 200 })).toBe('g')
    expect(elementAt(board, { x: 200, y: 200 })).toBeFalsy()
  })
})
