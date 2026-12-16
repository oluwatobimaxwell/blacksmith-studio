import { definitionOf } from '../registry/element-registry'
import { handleAt } from '../selection/handles'
import { elementAt } from '../selection/hit-test'
import { dotAt } from '../selection/join-at'
import { selectionBox } from '../selection/selection-box'
import { handleGesture } from './handle-gesture'
import { marqueeGesture } from './marquee-gesture'
import { moveGesture } from './move-gesture'
import { resizeGesture } from './resize-gesture'
import type { Tool } from './tool'

/** Handles and dots reach this far on the screen, whatever the zoom. */
const HANDLE_REACH = 6
const DOT_REACH = 8
/** The type drawn out of a dot: whatever registers as `arrow`. */
const JOINING_TYPE = 'arrow'

/** Choosing and moving: an element's own handle or a resize handle drags it, a dot draws an arrow out of the element
 *  under the pointer, an element is chosen and dragged, empty board drags out a box. */
export const selectTool: Tool = {
  start: (store, input) => {
    const { point, shift } = input
    const state = store.getState()
    state.finishEditing()
    const { board, selection, view, hovered } = state
    const only = selection.length === 1 ? board.elements[selection[0]!] : undefined
    const definition = only && definitionOf(only.type)
    if (only && definition && !only.locked) {
      const own = definition.handles
        ?.of(only, board)
        .find((handle) => Math.hypot(handle.at.x - point.x, handle.at.y - point.y) <= HANDLE_REACH / view.zoom)
      if (own) return handleGesture(store, only, definition, own.id)
      const box = definition.resize && !definition.handles ? selectionBox(board, selection) : null
      const handle = box && handleAt(box, point, HANDLE_REACH / view.zoom)
      if (handle) return resizeGesture(store, only, definition, box!, handle)
    }
    if (dotAt(board, hovered, point, DOT_REACH / view.zoom))
      return definitionOf(JOINING_TYPE)?.draw?.(store, input) ?? null
    const hit = elementAt(board, point)
    if (!hit) return marqueeGesture(store, point, shift)
    if (shift) {
      state.select(selection.includes(hit) ? selection.filter((id) => id !== hit) : [...selection, hit])
      return null
    }
    if (!selection.includes(hit)) state.select([hit])
    return moveGesture(store, point)
  },
}
