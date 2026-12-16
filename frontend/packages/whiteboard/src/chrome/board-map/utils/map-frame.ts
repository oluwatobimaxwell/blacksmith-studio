import type { Point, Rect } from '../../../model/geometry'
import { unionOf } from '../../../model/geometry'

/** The map's size on the screen, in pixels. */
export const MAP_SIZE = { width: 208, height: 136 }

/** Which part of the board the map shows: its top left on the board, and how many map pixels a board unit takes. */
export interface MapFrame {
  x: number
  y: number
  scale: number
}

/** The map's frame: everything on the board and the part in view, with some room round, centred in the map. */
export function mapFrame(content: Rect | null, shown: Rect): MapFrame {
  const all = unionOf(content ? [content, shown] : [shown])!
  const room = Math.max(all.w, all.h) * 0.08
  const scale = Math.min(MAP_SIZE.width / (all.w + 2 * room), MAP_SIZE.height / (all.h + 2 * room))
  return {
    x: all.x + all.w / 2 - MAP_SIZE.width / 2 / scale,
    y: all.y + all.h / 2 - MAP_SIZE.height / 2 / scale,
    scale,
  }
}

/** An area of the board, where it falls on the map. */
export const onMap = (frame: MapFrame, rect: Rect): Rect => ({
  x: (rect.x - frame.x) * frame.scale,
  y: (rect.y - frame.y) * frame.scale,
  w: rect.w * frame.scale,
  h: rect.h * frame.scale,
})

/** A point on the map, from its top left, as a point on the board. */
export const fromMap = (frame: MapFrame, point: Point): Point => ({
  x: frame.x + point.x / frame.scale,
  y: frame.y + point.y / frame.scale,
})
