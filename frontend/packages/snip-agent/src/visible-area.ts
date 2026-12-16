import type { SnipArea } from './protocol'

/** The part of a box the reader can see, in the viewport's CSS pixels; null when none of it is on screen. */
export function visibleArea(box: DOMRect, page: Window): SnipArea | null {
  const left = Math.max(box.left, 0)
  const top = Math.max(box.top, 0)
  const right = Math.min(box.right, page.innerWidth)
  const bottom = Math.min(box.bottom, page.innerHeight)
  if (right - left < 1 || bottom - top < 1) return null
  return { x: Math.round(left), y: Math.round(top), width: Math.round(right - left), height: Math.round(bottom - top) }
}
