import type { ComponentType } from 'react'
import { SHARED_CONTROLS } from '../chrome/controls/shared-controls'
import { barAbove } from '../chrome/utils/bar-place'
import { toScreen } from '../canvas/viewport'
import type { BoardElement } from '../model/board-element'
import type { BarControl, ControlProps } from '../registry/element-definition'
import { definitionOf } from '../registry/element-registry'
import { selectionBox } from '../selection/selection-box'
import { useBoard } from '../store/board-store-context'

/** The controls every selected type shares, in the first one's order. */
function sharedControls(elements: readonly BoardElement[]): ComponentType<ControlProps>[] {
  const lists = elements.map((element) => definitionOf(element.type)?.controls ?? [])
  const first: readonly BarControl[] = lists[0] ?? []
  return first
    .filter((control) => lists.every((list) => list.includes(control)))
    .map((control) => (typeof control === 'string' ? SHARED_CONTROLS[control] : control))
}

/** The floating bar over what is selected: where it floats, and the controls it holds. Hidden while dragging or
 *  typing. */
export function useFloatingBar() {
  const board = useBoard((state) => state.board)
  const selection = useBoard((state) => state.selection)
  const view = useBoard((state) => state.view)
  const busy = useBoard((state) => !!state.gestureStart || !!state.editing || !!state.marquee)
  const elements = selection.map((id) => board.elements[id]).filter((element): element is BoardElement => !!element)
  const box = selectionBox(board, selection)
  if (!box || busy || !elements.length) return null
  const top = toScreen(view, { x: box.x + box.w / 2, y: box.y })
  return { elements, controls: sharedControls(elements), at: barAbove(top) }
}
