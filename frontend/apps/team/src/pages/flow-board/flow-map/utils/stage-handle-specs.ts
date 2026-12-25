import { Position } from '@xyflow/react'
import { STAGE_HEAD_MIDDLE } from './flow-map-constants'
import type { StageHandle } from './flow-routes'

/** Somewhere for edges to attach, out of sight: nothing is wired by hand. */
const HIDDEN = {
  opacity: 0,
  width: 1,
  height: 1,
  minWidth: 1,
  minHeight: 1,
  border: 'none',
  pointerEvents: 'none' as const,
}

/** The sides' handles sit level with the heading, not the middle: stages grow with their tickets, and a row of them
 *  stays joined by straight lines however tall each is. */
const LEVEL = { ...HIDDEN, top: STAGE_HEAD_MIDDLE }

const SIDES = [
  { side: 'left', position: Position.Left },
  { side: 'right', position: Position.Right },
  { side: 'top', position: Position.Top },
  { side: 'bottom', position: Position.Bottom },
] as const

/** Every handle a stage has: a way in and a way out on each side. */
export const STAGE_HANDLE_SPECS = SIDES.flatMap(({ side, position }) =>
  (['in', 'out'] as const).map((way) => ({
    id: `${way}-${side}` as StageHandle,
    type: way === 'in' ? ('target' as const) : ('source' as const),
    position,
    style: position === Position.Left || position === Position.Right ? LEVEL : HIDDEN,
  })),
)
