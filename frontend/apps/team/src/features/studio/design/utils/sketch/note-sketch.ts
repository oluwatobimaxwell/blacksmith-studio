import type { Sketch } from './sketch-types'

/** A note's kept drawing as the editor reads it, or null when nothing was drawn on its screenshot. */
export function noteSketch(drawing: unknown): Sketch | null {
  const value = drawing as Partial<Sketch> | null
  return value && typeof value.width === 'number' && typeof value.height === 'number' && Array.isArray(value.shapes)
    ? (value as Sketch)
    : null
}
