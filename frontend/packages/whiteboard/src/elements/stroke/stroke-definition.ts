import { distanceToSegment } from '../../model/geometry'
import type { ElementDefinition } from '../../registry/element-definition'
import { drawStroke } from './draw-stroke'
import { LineColourControl } from '../../chrome/controls/line-colour-control'
import { STROKE_WIDTH, type StrokeElement } from './stroke-element'
import { strokeBounds, strokePoints, strokeResized } from './stroke-points'
import { StrokeView } from './stroke-view'

/** How far from a pen line, in board units, a press still lands on it. */
const REACH = 6

/** Lines drawn by hand with the pen. Picked by the line itself, not the room round it. */
export const strokeDefinition: ElementDefinition<StrokeElement> = {
  type: 'stroke',
  label: 'Pen',
  create: (id, at) => ({ id, type: 'stroke', x: at.x, y: at.y, points: [0, 0] }),
  draw: (store, { point }) => drawStroke(store, point),
  bounds: strokeBounds,
  hit: (stroke, point) => {
    const points = strokePoints(stroke)
    const reach = (stroke.width ?? STROKE_WIDTH) / 2 + REACH
    return points.some((at, index) => distanceToSegment(point, at, points[index + 1] ?? at) <= reach)
  },
  resize: strokeResized,
  View: StrokeView,
  controls: [LineColourControl, 'lock', 'delete'],
}
