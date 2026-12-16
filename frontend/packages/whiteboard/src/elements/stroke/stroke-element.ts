import type { ElementBase } from '../../model/board-element'
import type { BoardColour } from '../shared/board-colours'

/** A line drawn by hand: its points as `[dx, dy, dx, dy, …]` from where it starts, so moving it moves only `x` and `y`.
 *  In the page's ink unless it has a colour. */
export interface StrokeElement extends ElementBase {
  type: 'stroke'
  points: number[]
  color?: BoardColour
  width?: number
}

/** How thick a pen line is, in board units. */
export const STROKE_WIDTH = 3
