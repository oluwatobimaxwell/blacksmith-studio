import type { ElementBase } from '../../model/board-element'
import type { Point } from '../../model/geometry'
import type { Side } from '../../model/sides'

/** What an arrow ends in. */
export type ArrowHead = 'arrow' | 'circle' | 'none'

export type ArrowRoute = 'elbow' | 'straight' | 'curved'
export type LinePattern = 'solid' | 'dashed' | 'dotted'
export type LineWeight = 'thin' | 'regular' | 'thick'

/** A line joining two things, or running free. Each end is joined to an element, leaving or entering by a side (the
 *  one facing the other end when not named), or lies at a point: the start at `x` and `y`, the end at `end`. A joined
 *  end follows its element wherever it moves. */
export interface ArrowElement extends ElementBase {
  type: 'arrow'
  from?: string
  to?: string
  fromSide?: Side
  toSide?: Side
  end: Point
  label?: string
  head?: ArrowHead
  /** How it runs between its ends: in right angles, straight, or in a curve; right angles when left out. */
  route?: ArrowRoute
  /** Its colour, by the board's name or a code; the page's softened ink when left out. */
  color?: string
  pattern?: LinePattern
  weight?: LineWeight
  /** Dashes flowing along it from start to end, for what moves. */
  animated?: boolean
}
