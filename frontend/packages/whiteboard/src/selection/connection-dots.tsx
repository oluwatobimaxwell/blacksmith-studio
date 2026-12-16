import { SIDES, sidePoint } from '../model/sides'
import { boundsOfElement } from '../registry/element-geometry'
import { useBoard } from '../store/board-store-context'
import { SELECTION_ACCENT as ACCENT } from './selection-accent'

/** A dot in the middle of each side of the element under the pointer, to draw an arrow out of or drop one on.
 *  Hidden while that element is being dragged or typed in. */
export function ConnectionDots() {
  const board = useBoard((state) => state.board)
  const zoom = useBoard((state) => state.view.zoom)
  const hovered = useBoard((state) => state.hovered)
  const busy = useBoard(
    (state) =>
      (!!state.gestureStart && state.selection.includes(state.hovered ?? '')) || state.editing === state.hovered,
  )
  const element = hovered ? board.elements[hovered] : undefined
  const box = element && boundsOfElement(element, board)
  if (!box || busy) return null
  return (
    <g pointerEvents="none">
      {SIDES.map((side) => {
        const at = sidePoint(box, side)
        return (
          <circle
            key={side}
            cx={at.x}
            cy={at.y}
            r={4.5 / zoom}
            fill="var(--chakra-colors-white)"
            stroke={ACCENT}
            strokeWidth={1.5 / zoom}
          />
        )
      })}
    </g>
  )
}
