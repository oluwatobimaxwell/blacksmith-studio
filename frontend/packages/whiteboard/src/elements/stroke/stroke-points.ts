import type { Point, Rect } from '../../model/geometry'
import { STROKE_WIDTH, type StrokeElement } from './stroke-element'

/** A stroke's points on the board. */
export function strokePoints(stroke: StrokeElement): Point[] {
  const points: Point[] = []
  for (let at = 0; at + 1 < stroke.points.length; at += 2)
    points.push({ x: stroke.x + stroke.points[at]!, y: stroke.y + stroke.points[at + 1]! })
  return points
}

/** The box a stroke takes, its line's thickness counted. */
export function strokeBounds(stroke: StrokeElement): Rect {
  const points = strokePoints(stroke)
  const half = (stroke.width ?? STROKE_WIDTH) / 2
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const [left, top] = [Math.min(...xs, stroke.x) - half, Math.min(...ys, stroke.y) - half]
  return { x: left, y: top, w: Math.max(...xs, stroke.x) + half - left, h: Math.max(...ys, stroke.y) + half - top }
}

/** A stroke stretched into a new box, its points scaled from the old one. */
export function strokeResized(stroke: StrokeElement, box: Rect): StrokeElement {
  const half = (stroke.width ?? STROKE_WIDTH) / 2
  const inside = (rect: Rect) => ({ x: rect.x + half, y: rect.y + half, w: rect.w - 2 * half, h: rect.h - 2 * half })
  const [from, to] = [inside(strokeBounds(stroke)), inside(box)]
  const [sx, sy] = [from.w ? to.w / from.w : 1, from.h ? to.h / from.h : 1]
  const moved = strokePoints(stroke).map((point) => ({
    x: to.x + (point.x - from.x) * sx,
    y: to.y + (point.y - from.y) * sy,
  }))
  const start = moved[0] ?? { x: to.x, y: to.y }
  return { ...stroke, x: start.x, y: start.y, points: moved.flatMap((point) => [point.x - start.x, point.y - start.y]) }
}
