import type { Point } from '../model/geometry'
import { movedBy } from '../store/moved-by'
import type { BoardStoreApi } from '../store/create-board-store'
import type { ToolGesture } from './tool'

/** Dragging what is selected, with what it carries: each unlocked element follows the pointer, kept as one step when
 *  it lifts. */
export function moveGesture(store: BoardStoreApi, from: Point): ToolGesture {
  const { board, selection } = store.getState()
  store.getState().startGesture()
  return {
    move: ({ point }) => store.getState().put(movedBy(board, selection, point.x - from.x, point.y - from.y)),
    end: () => store.getState().endGesture(),
  }
}
