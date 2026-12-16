import type { BoardElement } from '../model/board-element'
import type { ElementDefinition } from '../registry/element-definition'
import type { BoardStoreApi } from '../store/create-board-store'
import type { ToolGesture } from './tool'

/** Dragging one of an element's own handles, such as an arrow's end: its type says what it becomes. */
export function handleGesture(
  store: BoardStoreApi,
  element: BoardElement,
  definition: ElementDefinition,
  handle: string,
): ToolGesture {
  store.getState().startGesture()
  return {
    move: ({ point }) =>
      store.getState().put([definition.handles!.drag(element, handle, point, store.getState().board)]),
    end: () => store.getState().endGesture(),
  }
}
