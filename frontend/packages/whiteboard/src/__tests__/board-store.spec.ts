import { describe, expect, it, vi } from 'vitest'
import { registerElements } from '../elements/register-elements'
import { EMPTY_BOARD } from '../model/board-document'
import { createBoardStore } from '../store/create-board-store'
import { elementActions } from '../store/element-actions'

registerElements()

const box = { id: 'a', type: 'shape', kind: 'rounded', x: 0, y: 0, w: 100, h: 50 }

describe('createBoardStore', () => {
  it('should keep a whole drag as one step, heard once', () => {
    const changed = vi.fn()
    const store = createBoardStore(EMPTY_BOARD, changed)
    store.getState().add(box)
    store.getState().startGesture()
    store.getState().put([{ ...box, x: 10 }])
    store.getState().put([{ ...box, x: 20 }])
    store.getState().endGesture()
    expect(changed).toHaveBeenCalledTimes(2)
    store.getState().undo()
    expect(store.getState().board.elements.a!.x).toBe(0)
    store.getState().redo()
    expect(store.getState().board.elements.a!.x).toBe(20)
  })

  it('should leave locked elements alone and copy what is selected beside it', () => {
    const store = createBoardStore(EMPTY_BOARD)
    store.getState().add({ ...box, locked: true })
    store.getState().select(['a'])
    const actions = elementActions(store)
    actions.remove()
    expect(store.getState().board.order).toEqual(['a'])
    actions.duplicate()
    const [, copy] = store.getState().board.order
    expect(store.getState().board.elements[copy!]).toMatchObject({ x: 24, y: 24, locked: false })
    expect(store.getState().selection).toEqual([copy])
  })
})

describe('typing words', () => {
  it('should keep the words typed when another press ends the typing', () => {
    const store = createBoardStore(EMPTY_BOARD)
    store.getState().add({ ...box, text: 'Old' })
    store.getState().startEditing('a')
    store.getState().typeWords('Auth API')
    store.getState().setTool('hand')
    expect(store.getState().editing).toBeNull()
    expect(store.getState().board.elements.a!.text).toBe('Auth API')
  })

  it('should take away a new text left with no words', () => {
    const store = createBoardStore(EMPTY_BOARD)
    store.getState().add({ id: 't', type: 'text', x: 0, y: 0, text: '' })
    store.getState().startEditing('t')
    store.getState().finishEditing()
    expect(store.getState().board.order).toEqual([])
  })

  it('should keep a new shape left with no words', () => {
    const store = createBoardStore(EMPTY_BOARD)
    store.getState().add({ id: 's', type: 'shape', kind: 'cloud', x: 0, y: 0, w: 220, h: 140 })
    store.getState().startEditing('s')
    store.getState().finishEditing()
    expect(store.getState().board.order).toEqual(['s'])
  })
})
