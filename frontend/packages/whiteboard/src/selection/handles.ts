import type { Point, Rect } from '../model/geometry'

/** The eight handles round a box, by the sides they move. */
export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

export const HANDLES: readonly Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']

/** Where a handle sits on a box. */
export function handlePoint(box: Rect, handle: Handle): Point {
  const x = handle.includes('w') ? box.x : handle.includes('e') ? box.x + box.w : box.x + box.w / 2
  const y = handle.includes('n') ? box.y : handle.includes('s') ? box.y + box.h : box.y + box.h / 2
  return { x, y }
}

/** The handle under a point, within `reach` board units, or none. */
export function handleAt(box: Rect, point: Point, reach: number): Handle | null {
  return (
    HANDLES.find((handle) => {
      const at = handlePoint(box, handle)
      return Math.abs(at.x - point.x) <= reach && Math.abs(at.y - point.y) <= reach
    }) ?? null
  )
}

/** The box after its handle was dragged to a point: the sides that handle moves follow it, never past each other. */
export function resizedBox(box: Rect, handle: Handle, point: Point): Rect {
  let [left, top, right, bottom] = [box.x, box.y, box.x + box.w, box.y + box.h]
  if (handle.includes('w')) left = Math.min(point.x, right - 1)
  if (handle.includes('e')) right = Math.max(point.x, left + 1)
  if (handle.includes('n')) top = Math.min(point.y, bottom - 1)
  if (handle.includes('s')) bottom = Math.max(point.y, top + 1)
  return { x: left, y: top, w: right - left, h: bottom - top }
}
