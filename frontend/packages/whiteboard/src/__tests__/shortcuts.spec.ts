import { describe, expect, it } from 'vitest'
import { fittedToBoard, fullSize, zoomedAbout } from '../canvas/view-moves'
import { clipboardText, fromClipboard } from '../clipboard/board-clipboard'
import type { ArrowElement } from '../elements/arrow/arrow-element'
import { registerElements } from '../elements/register-elements'
import { boardOf } from '../model/board-of'
import type { BoardElement } from '../model/board-element'
import { createBoardStore } from '../store/create-board-store'
import { elementActions } from '../store/element-actions'
import { selfContained } from '../store/self-contained'

registerElements()

const shape = (id: string, x: number): BoardElement => ({ id, type: 'shape', kind: 'rounded', x, y: 0, w: 100, h: 60 })
const arrow = { id: 'r', type: 'arrow', x: 0, y: 0, end: { x: 0, y: 0 }, from: 'a', to: 'b' } as unknown as BoardElement
const screen = { width: 1000, height: 800 }

const setUp = (...elements: BoardElement[]) => {
  const store = createBoardStore(boardOf(elements))
  return { store, actions: elementActions(store) }
}

describe('shortcuts', () => {
  it('should duplicate in one undo step, the copied arrow joining the copies', () => {
    const { store, actions } = setUp(shape('a', 0), shape('b', 300), arrow)
    store.getState().select(['a', 'b', 'r'])
    actions.duplicate()
    const board = store.getState().board
    const copy = board.elements[
      store.getState().selection.find((id) => board.elements[id]!.type === 'arrow')!
    ] as unknown as ArrowElement
    expect([copy.from, copy.to]).not.toContain('a')
    expect(store.getState().selection).toContain(copy.from)
    store.getState().undo()
    expect(store.getState().board.order).toEqual(['a', 'b', 'r'])
  })

  it('should leave a copied arrow free where its end was when what it joined is not copied', () => {
    const { store } = setUp(shape('a', 0), shape('b', 300), arrow)
    const [alone] = selfContained(
      [store.getState().board.elements.r!],
      store.getState().board,
    ) as unknown as ArrowElement[]
    expect(alone!.from).toBeUndefined()
    expect(alone!.to).toBeUndefined()
    expect(alone!.end.x).toBeGreaterThanOrEqual(300)
  })

  it('should read back only what the board itself copied', () => {
    const elements = [shape('a', 0)]
    expect(fromClipboard(clipboardText(elements))).toEqual(elements)
    expect(fromClipboard('just words')).toBeNull()
    expect(fromClipboard('{"elements": []}')).toBeNull()
  })

  it('should paste copies in one step without taking any id on the board', () => {
    const { store, actions } = setUp(shape('a', 0))
    actions.paste([shape('a', 0)], 50, 0)
    const ids = store.getState().board.order
    expect(ids).toHaveLength(2)
    expect(store.getState().board.elements[ids[1]!]!.x).toBe(50)
  })

  it('should nudge what is selected and what a group carries, in one step, leaving locked things', () => {
    const group = { id: 'g', type: 'container', x: -20, y: -40, w: 200, h: 140 } as BoardElement
    const { store, actions } = setUp(group, shape('a', 0), { ...shape('l', 600), locked: true })
    store.getState().select(['g', 'l'])
    actions.nudge(10, 0)
    const { elements } = store.getState().board
    expect([elements.g!.x, elements.a!.x, elements.l!.x]).toEqual([-10, 10, 600])
    store.getState().undo()
    expect(store.getState().board.elements.a!.x).toBe(0)
  })

  it('should select everything on the board', () => {
    const { store, actions } = setUp(shape('a', 0), shape('b', 300))
    actions.selectAll()
    expect(store.getState().selection).toEqual(['a', 'b'])
  })

  it('should fit the whole board in view, and come back to full size', () => {
    const board = boardOf([shape('a', 0), shape('b', 3000)])
    const fitted = fittedToBoard({ x: 0, y: 0, zoom: 1 }, screen, board)
    expect(fitted.zoom).toBeLessThan(1)
    expect(fullSize(fitted, screen).zoom).toBe(1)
    expect(zoomedAbout({ x: 0, y: 0, zoom: 1 }, screen, 2).zoom).toBe(2)
  })
})
