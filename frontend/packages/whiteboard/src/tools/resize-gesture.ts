import type { BoardElement } from '../model/board-element'
import type { Rect } from '../model/geometry'
import type { ElementDefinition } from '../registry/element-definition'
import { resizedBox, type Handle } from '../selection/handles'
import type { BoardStoreApi } from '../store/create-board-store'
import type { ToolGesture } from './tool'

/** Dragging a handle of one element: its type says what the new box makes of it. */
export function resizeGesture(
  store: BoardStoreApi,
  element: BoardElement,
  definition: ElementDefinition,
  box: Rect,
  handle: Handle,
): ToolGesture {
  store.getState().startGesture()
  return {
    move: ({ point }) => store.getState().put([definition.resize!(element, resizedBox(box, handle, point))]),
    end: () => store.getState().endGesture(),
  }
}
