import { spanned, type Point } from '../model/geometry'
import { elementsIn } from '../selection/hit-test'
import type { BoardStoreApi } from '../store/create-board-store'
import type { ToolGesture } from './tool'

/** Dragging out a box on empty board: what it reaches is selected when the pointer lifts, added to what was with
 *  shift. */
export function marqueeGesture(store: BoardStoreApi, from: Point, adding: boolean): ToolGesture {
  const before = adding ? store.getState().selection : []
  return {
    move: ({ point }) => store.getState().setMarquee(spanned(from, point)),
    end: ({ point }) => {
      const reached = elementsIn(store.getState().board, spanned(from, point))
      store.getState().setMarquee(null)
      store.getState().select([...new Set([...before, ...reached])])
    },
  }
}
