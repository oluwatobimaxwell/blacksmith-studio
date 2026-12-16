import { centredOn } from '../canvas/view-moves'
import { toBoard, toScreen } from '../canvas/viewport'
import { boundsOfElement } from '../registry/element-geometry'
import { elementAt } from '../selection/hit-test'
import type { BoardStoreApi } from '../store/create-board-store'
import type { BoardHandle } from './board-handle'
import { elementLabel } from './element-label'

/** The handle on a board kept in a store. */
export function createBoardHandle(store: BoardStoreApi): BoardHandle {
  return {
    elementAt: (point) => {
      const { board } = store.getState()
      const id = elementAt(board, point)
      return id ? { id, label: elementLabel(board.elements[id]!) } : null
    },
    pinOf: (id) => {
      const { board } = store.getState()
      const box = board.elements[id] && boundsOfElement(board.elements[id], board)
      return box ? { x: box.x + box.w, y: box.y } : null
    },
    toBoard: (screen) => toBoard(store.getState().view, screen),
    toScreen: (point) => toScreen(store.getState().view, point),
    reveal: (point) => {
      const { view, screen, setView } = store.getState()
      setView(centredOn(view, screen, point))
    },
    subscribe: (listener) =>
      store.subscribe((state, before) => {
        if (state.board !== before.board || state.view !== before.view) listener()
      }),
  }
}
