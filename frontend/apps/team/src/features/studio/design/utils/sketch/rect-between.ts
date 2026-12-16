import type { SketchPoint } from './sketch-types'

export interface SketchRect {
  x: number
  y: number
  w: number
  h: number
}

/** The rectangle two corners span, whichever way it was dragged. */
export function rectBetween(a: SketchPoint, b: SketchPoint): SketchRect {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }
}
