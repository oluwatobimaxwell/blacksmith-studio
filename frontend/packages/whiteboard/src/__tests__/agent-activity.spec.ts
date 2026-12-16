import { describe, expect, it } from 'vitest'
import { applyCanvasEdits } from '../edits/apply-canvas-edits'
import { registerElements } from '../elements/register-elements'
import { EMPTY_BOARD } from '../model/board-document'
import { createBoardStore } from '../store/create-board-store'

registerElements()

const claim = { x: 0, y: 0, w: 800, h: 600 }

describe('an agent at work', () => {
  it('should mark what it adds and changes, and say how much it touched when done', () => {
    const store = createBoardStore(EMPTY_BOARD)
    store.getState().agentStarts({ name: 'Agent', claim })
    expect(store.getState()).toMatchObject({ following: true, agentWriteCount: 0 })
    const first = applyCanvasEdits(EMPTY_BOARD, [{ add: [{ id: 'a', type: 'shape', row: 0, col: 0 }] }])
    store.getState().agentWrites(first)
    store
      .getState()
      .agentWrites(
        applyCanvasEdits(first, [
          { change: [{ id: 'a', color: 'blue' }], add: [{ id: 'b', type: 'note', about: 'a' }] },
        ]),
      )
    expect(store.getState().marks).toMatchObject({ a: { kind: 'added', write: 2 }, b: { kind: 'added', write: 2 } })
    store.getState().agentEnds()
    expect(store.getState()).toMatchObject({ agent: null, following: false, agentToast: 'Agent added 2 items' })
  })

  it("should let its writes be undone like people's steps", () => {
    const store = createBoardStore(EMPTY_BOARD)
    store.getState().agentStarts({ name: 'Agent', claim })
    store.getState().agentWrites(applyCanvasEdits(EMPTY_BOARD, [{ add: [{ id: 'a', type: 'shape', row: 0, col: 0 }] }]))
    store.getState().undo()
    expect(store.getState().board.order).toEqual([])
  })
})
