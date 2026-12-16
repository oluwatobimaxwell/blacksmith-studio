import type { SketchPoint } from './sketch-types'

/** How thick a mark is drawn on a screenshot this wide: visible on a large one without swamping a small one. */
export function sketchStroke(width: number): number {
  return Math.max(3, Math.round(width / 320))
}

/** The size text labels are drawn at, for a stroke. */
export function sketchFontSize(stroke: number): number {
  return stroke * 7
}

/** The two back corners of an arrow's head, for an arrow from `from` to `to`. */
export function arrowHead(from: SketchPoint, to: SketchPoint, stroke: number): [SketchPoint, SketchPoint] {
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  const length = stroke * 5
  const spread = Math.PI / 7
  return [
    { x: to.x - length * Math.cos(angle - spread), y: to.y - length * Math.sin(angle - spread) },
    { x: to.x - length * Math.cos(angle + spread), y: to.y - length * Math.sin(angle + spread) },
  ]
}

/** A point under the pointer, in the screenshot's pixels, from where the screenshot is drawn on screen. */
export function pointOnImage(
  client: { clientX: number; clientY: number },
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
  size: { width: number; height: number },
): SketchPoint {
  return {
    x: Math.round(((client.clientX - rect.left) / rect.width) * size.width),
    y: Math.round(((client.clientY - rect.top) / rect.height) * size.height),
  }
}

/** Points as an SVG `points` attribute. */
export function svgPoints(points: readonly SketchPoint[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(' ')
}
