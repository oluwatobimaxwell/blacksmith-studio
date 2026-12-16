import type { SketchPoint, SketchRect } from '../sketch'
import type { ScreenBox } from './snip-types'

/** Smaller than this in CSS pixels a side is a click, which snips the whole frame. */
const MIN_SIDE = 8

/** Where the pointer is on the overlay, from the overlay's corner. */
export function pointOnOverlay(pointer: { clientX: number; clientY: number }, overlay: ScreenBox): SketchPoint {
  return { x: pointer.clientX - overlay.left, y: pointer.clientY - overlay.top }
}

/** The part chosen, on screen: the area dragged out on the overlay, or the whole frame for a click. */
export function snipSelection(overlay: ScreenBox, dragged: SketchRect | null, frame: ScreenBox | null): ScreenBox {
  if (!dragged || dragged.w < MIN_SIDE || dragged.h < MIN_SIDE) return frame ?? overlay
  return { left: overlay.left + dragged.x, top: overlay.top + dragged.y, width: dragged.w, height: dragged.h }
}
