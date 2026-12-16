import { describe, expect, it } from 'vitest'
import { registerElements } from '../elements/register-elements'
import { EMPTY_BOARD } from '../model/board-document'
import { createBoardStore } from '../store/create-board-store'
import { makeTool } from '../tools/make-tool'

registerElements()

describe('notes', () => {
  it('should make a yellow square note centred where the board is pressed, its words open for typing', () => {
    const store = createBoardStore(EMPTY_BOARD)
    makeTool('note').start(store, { point: { x: 300, y: 300 }, screen: { x: 0, y: 0 }, shift: false })
    const [id] = store.getState().board.order
    expect(store.getState().board.elements[id!]).toMatchObject({
      type: 'note',
      x: 200,
      y: 200,
      w: 200,
      h: 200,
      color: 'yellow',
    })
    expect(store.getState().editing).toBe(id)
    store.getState().typeWords('Rate limit sign-in tries')
    store.getState().finishEditing()
    expect(store.getState().board.elements[id!]!.text).toBe('Rate limit sign-in tries')
  })
})
