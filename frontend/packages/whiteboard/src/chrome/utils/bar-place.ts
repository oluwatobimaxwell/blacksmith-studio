import type { Point } from '../../model/geometry'

/** Room between a bar and what it floats over, and a bar's own height, on the screen. */
const ABOVE = 12
const BAR_HEIGHT = 38

/** Where a bar's top sits to float centred above a point on the screen. */
export const barAbove = (top: Point): Point => ({ x: top.x, y: top.y - ABOVE - BAR_HEIGHT })
