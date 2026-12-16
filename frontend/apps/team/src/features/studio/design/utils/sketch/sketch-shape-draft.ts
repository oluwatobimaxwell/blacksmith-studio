import { rectBetween } from './rect-between'
import type { SketchPoint, SketchShape, SketchTool } from './sketch-types'

/** A mark begun where the pointer went down. Text is not dragged out: it is placed and typed. */
export function startShape(tool: Exclude<SketchTool, 'text'>, color: string, at: SketchPoint): SketchShape {
  const id = crypto.randomUUID()
  if (tool === 'box') return { id, kind: 'box', color, x: at.x, y: at.y, w: 0, h: 0 }
  if (tool === 'arrow') return { id, kind: 'arrow', color, from: at, to: at }
  return { id, kind: 'pen', color, points: [at] }
}

/** The mark as the pointer moves: a box from where it began to here, an arrow to here, a pen line through here.
 *  `anchor` is where the pointer went down. */
export function growShape(shape: SketchShape, anchor: SketchPoint, to: SketchPoint): SketchShape {
  if (shape.kind === 'box') {
    return { ...shape, ...rectBetween(anchor, to) }
  }
  if (shape.kind === 'arrow') return { ...shape, to }
  if (shape.kind === 'pen') return { ...shape, points: [...shape.points, to] }
  return shape
}

/** Whether a mark is big enough to keep: a click that never moved draws nothing. */
export function isShapeWorthKeeping(shape: SketchShape): boolean {
  if (shape.kind === 'box') return shape.w > 4 && shape.h > 4
  if (shape.kind === 'arrow') return Math.hypot(shape.to.x - shape.from.x, shape.to.y - shape.from.y) > 8
  if (shape.kind === 'pen') return shape.points.length > 2
  return shape.text.trim().length > 0
}
