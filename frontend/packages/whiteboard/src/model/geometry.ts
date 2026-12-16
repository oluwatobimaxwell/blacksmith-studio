/** A point on the board, in board units. */
export interface Point {
  x: number
  y: number
}

/** An upright box on the board: its top left corner and its size. */
export interface Rect extends Point {
  w: number
  h: number
}

/** Whether a point lies inside a box, with `room` around it. */
export const contains = (rect: Rect, point: Point, room = 0) =>
  point.x >= rect.x - room &&
  point.x <= rect.x + rect.w + room &&
  point.y >= rect.y - room &&
  point.y <= rect.y + rect.h + room

/** Whether two boxes overlap. */
export const intersects = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** The box two corners span, whichever way they were dragged. */
export const spanned = (a: Point, b: Point): Rect => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  w: Math.abs(b.x - a.x),
  h: Math.abs(b.y - a.y),
})

/** The box round several, or null for none. */
export function unionOf(rects: readonly Rect[]): Rect | null {
  if (!rects.length) return null
  const left = Math.min(...rects.map((rect) => rect.x))
  const top = Math.min(...rects.map((rect) => rect.y))
  const right = Math.max(...rects.map((rect) => rect.x + rect.w))
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.h))
  return { x: left, y: top, w: right - left, h: bottom - top }
}

/** How far a point is from the straight piece between `a` and `b`. */
export function distanceToSegment(point: Point, a: Point, b: Point) {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const length = dx * dx + dy * dy
  const t = length ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length)) : 0
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy))
}

/** Whether a level or upright piece of line passes through the inside of a box, its edge not counted. */
export function crosses(a: Point, b: Point, box: Rect, edge = 1) {
  const [left, right, top, bottom] = [box.x + edge, box.x + box.w - edge, box.y + edge, box.y + box.h - edge]
  if (a.y === b.y) return a.y > top && a.y < bottom && Math.max(a.x, b.x) > left && Math.min(a.x, b.x) < right
  return a.x > left && a.x < right && Math.max(a.y, b.y) > top && Math.min(a.y, b.y) < bottom
}

/** The middle of a box. */
export const centreOf = (box: Rect): Point => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 })

/** Whether a box lies wholly inside another. */
export const encloses = (outer: Rect, box: Rect) =>
  box.x >= outer.x && box.y >= outer.y && box.x + box.w <= outer.x + outer.w && box.y + box.h <= outer.y + outer.h
