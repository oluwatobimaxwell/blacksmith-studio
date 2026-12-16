import { arrowHead, sketchFontSize, sketchStroke } from './sketch-measure'
import type { Sketch } from './sketch-types'

/** The marks drawn onto a canvas the size of the screenshot, as the editor shows them, so the picture kept with a
 *  note matches what was drawn. Text gets a dark outline so it reads on any page. */
export function paintSketch(context: CanvasRenderingContext2D, sketch: Sketch): void {
  const stroke = sketchStroke(sketch.width)
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.lineWidth = stroke
  for (const shape of sketch.shapes) {
    context.strokeStyle = shape.color
    context.fillStyle = shape.color
    if (shape.kind === 'box') {
      context.strokeRect(shape.x, shape.y, shape.w, shape.h)
    } else if (shape.kind === 'arrow') {
      const [left, right] = arrowHead(shape.from, shape.to, stroke)
      context.beginPath()
      context.moveTo(shape.from.x, shape.from.y)
      context.lineTo(shape.to.x, shape.to.y)
      context.stroke()
      context.beginPath()
      context.moveTo(shape.to.x, shape.to.y)
      context.lineTo(left.x, left.y)
      context.lineTo(right.x, right.y)
      context.closePath()
      context.fill()
    } else if (shape.kind === 'pen') {
      context.beginPath()
      shape.points.forEach((point, index) =>
        index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y),
      )
      context.stroke()
    } else {
      context.font = `600 ${sketchFontSize(stroke)}px Inter, system-ui, sans-serif`
      context.textBaseline = 'top'
      context.lineWidth = stroke * 0.8
      context.strokeStyle = 'rgba(0, 0, 0, 0.75)'
      context.strokeText(shape.text, shape.at.x, shape.at.y)
      context.fillText(shape.text, shape.at.x, shape.at.y)
      context.lineWidth = stroke
    }
  }
}
