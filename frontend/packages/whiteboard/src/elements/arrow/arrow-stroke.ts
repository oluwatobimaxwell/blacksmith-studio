import { LINE_INK } from '../shared/board-colours'
import { lineInk } from '../shared/line-ink'
import type { ArrowElement, LinePattern, LineWeight } from './arrow-element'

/** How thick each weight of line is. */
export const LINE_WIDTHS: Record<LineWeight, number> = { thin: 1.5, regular: 2.5, thick: 4 }

/** Each pattern's dashes and gaps, as multiples of the line's width; a dotted line's dashes are round caps. */
const PATTERNS: Record<LinePattern, [number, number] | null> = { solid: null, dashed: [4, 3.5], dotted: [0, 2.6] }

/** A pattern's dashes and gaps for a line of a width; none for a solid line. */
export function dashOf(pattern: LinePattern, width: number): [number, number] | null {
  const shares = PATTERNS[pattern]
  return shares && [Math.max(shares[0] * width, 0.01), shares[1] * width]
}

/** How an arrow's line is drawn: its colour, width and dashes, and how far its dashes move in one beat when it flows.
 *  A flowing solid line flows in dashes. */
export function arrowStroke(arrow: ArrowElement) {
  const width = LINE_WIDTHS[arrow.weight ?? 'thin']
  const dash = dashOf(
    arrow.pattern === 'solid' || !arrow.pattern ? (arrow.animated ? 'dashed' : 'solid') : arrow.pattern,
    width,
  )
  return {
    color: arrow.color ? lineInk(arrow.color) : LINE_INK,
    width,
    dasharray: dash?.join(' '),
    flow: arrow.animated && dash ? dash[0]! + dash[1]! : undefined,
  }
}
