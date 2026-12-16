import { isOverStudioPanel } from '@/features/studio-panel'

/** A point in the window's coordinates. */
export interface Point {
  x: number
  y: number
}

/** Whether a point is outside an element's box; never, with no point or no element to measure. */
export function isPointOutside(element: Element | null, point: Point | null): boolean {
  if (!element || !point) return false
  const box = element.getBoundingClientRect()
  return point.x < box.left || point.x > box.right || point.y < box.top || point.y > box.bottom
}

/** Whether a point outside the board is over the studio panel beside it. */
export function isOverPanelOutside(board: Element | null, point: Point | null): boolean {
  return point !== null && isPointOutside(board, point) && isOverStudioPanel(point.x, point.y)
}
