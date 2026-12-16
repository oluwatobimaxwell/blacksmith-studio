import type { SizedElement } from '../../model/board-element'
import type { Rect } from '../../model/geometry'

/** The smallest a box can be resized to. */
const LEAST = 24

/** The box an element with its own size takes. */
export const sizedBounds = ({ x, y, w, h }: SizedElement): Rect => ({ x, y, w, h })

/** An element with its own size given a new box from its handles, never smaller than the least. */
export const sizedResize = <E extends SizedElement>(element: E, box: Rect): E => ({
  ...element,
  x: box.x,
  y: box.y,
  w: Math.max(LEAST, box.w),
  h: Math.max(LEAST, box.h),
})
