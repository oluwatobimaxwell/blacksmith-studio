import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { applyCanvasEdits } from '../edits/apply-canvas-edits'
import { registerElements } from '../elements/register-elements'
import { useIncomingBoard } from '../hooks/use-incoming-board'
import { EMPTY_BOARD, type BoardDocument } from '../model/board-document'
import { createBoardStore } from '../store/create-board-store'

registerElements()

const claim = { x: 0, y: 0, w: 800, h: 600 }
const twoBoxes = applyCanvasEdits(EMPTY_BOARD, [
  {
    add: [
      { id: 'a', type: 'shape', row: 0, col: 0 },
      { id: 'b', type: 'shape', row: 0, col: 1 },
    ],
  },
])
/** The board as it comes back from where it is kept: the same fields, all new objects. */
const readBack = (board: BoardDocument): BoardDocument => JSON.parse(JSON.stringify(board))

describe('boards that arrive', () => {
  it('should mark only what the agent changed when its board is read back from the server', () => {
    const store = createBoardStore(twoBoxes)
    store.getState().agentStarts({ name: 'Agent', claim })
    store.getState().agentWrites(readBack(applyCanvasEdits(twoBoxes, [{ change: [{ id: 'a', color: 'blue' }] }])))
    expect(Object.keys(store.getState().marks)).toEqual(['a'])
  })

  it('should not let undo step back past a board that arrived from elsewhere', () => {
    const store = createBoardStore(EMPTY_BOARD)
    store.getState().add({ id: 'mine', type: 'shape', kind: 'rect', x: 0, y: 0, w: 10, h: 10 })
    store.getState().takeBoard(twoBoxes)
    store.getState().undo()
    expect(store.getState().board).toBe(twoBoxes)
  })

  it("should keep the agent's write when a drag in hand is cancelled", () => {
    const store = createBoardStore(twoBoxes)
    store.getState().startGesture()
    store.getState().put([{ ...twoBoxes.elements.a!, x: 999 }])
    store.getState().agentStarts({ name: 'Agent', claim })
    store.getState().agentWrites(applyCanvasEdits(twoBoxes, [{ add: [{ id: 'c', type: 'note', text: 'Why?' }] }]))
    expect(store.getState().board.elements.a!.x).toBe(999)
    store.getState().cancelGesture()
    expect(store.getState().board.elements.c).toBeDefined()
    expect(store.getState().board.elements.a!.x).toBe(twoBoxes.elements.a!.x)
  })

  it("should count the agent's last write when it arrives as the agent ends", () => {
    const store = createBoardStore(EMPTY_BOARD)
    const { rerender } = renderHook(({ board, agent }) => useIncomingBoard(store, board, agent), {
      initialProps: {
        board: EMPTY_BOARD,
        agent: { name: 'Agent', claim } as { name: string; claim: typeof claim } | null,
      },
    })
    rerender({ board: twoBoxes, agent: null })
    expect(store.getState().agentToast).toBe('Agent added 2 items')
  })

  it('should take a claim that comes after the agent starts', () => {
    const store = createBoardStore(EMPTY_BOARD)
    const { rerender } = renderHook(({ agent }) => useIncomingBoard(store, EMPTY_BOARD, agent), {
      initialProps: { agent: { name: 'Agent', claim: null } as { name: string; claim: typeof claim | null } },
    })
    rerender({ agent: { name: 'Agent', claim } })
    expect(store.getState().agent?.claim).toEqual(claim)
    expect(store.getState().agentCursor).toEqual({ x: 400, y: 300 })
  })
})
