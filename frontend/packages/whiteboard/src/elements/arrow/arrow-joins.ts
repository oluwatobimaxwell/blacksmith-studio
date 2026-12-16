import type { Point } from '../../model/geometry'
import type { Join } from '../../selection/join-at'
import type { ArrowElement } from './arrow-element'

/** The arrow with its start joined, or lying free at a point. */
export const withStart = (arrow: ArrowElement, join: Join | null, point: Point): ArrowElement =>
  join
    ? { ...arrow, from: join.id, fromSide: join.side }
    : { ...arrow, from: undefined, fromSide: undefined, x: point.x, y: point.y }

/** The arrow with its end joined, or lying free at a point. */
export const withEnd = (arrow: ArrowElement, join: Join | null, point: Point): ArrowElement =>
  join
    ? { ...arrow, to: join.id, toSide: join.side, end: point }
    : { ...arrow, to: undefined, toSide: undefined, end: point }
