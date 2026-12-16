import type { BoardDocument } from '../../model/board-document'
import type { Point, Rect } from '../../model/geometry'
import type { WordsLook } from '../../registry/element-definition'
import { PAGE_INK } from '../shared/board-colours'
import { pixelsOf } from '../shared/text-sizes'
import { wordsGuess } from '../shared/words-guess'
import type { ArrowElement } from './arrow-element'
import { arrowPath } from './arrow-path'
import { routeMiddle } from './route-points'

/** How wide a label may run before it wraps, and the room round its words. */
const WRAP = 200
const PAD = 6
/** More room at a label's ends than above and below, as a pill wants. */
const SIDE = 8
export const LABEL_SIZE = pixelsOf('small')

/** A label's words: small, in the page's ink. */
export const ARROW_LABEL_LOOK: WordsLook = { ink: PAGE_INK, size: LABEL_SIZE }

/** The box a label takes, centred on the point it sits at; wide enough to type in when it has no words yet. */
export function arrowLabelBox(text: string, at: Point): Rect {
  const size = wordsGuess(text || 'Label', LABEL_SIZE, WRAP)
  const [w, h] = [size.w + 2 * (PAD + SIDE), size.h + PAD + 2]
  return { x: at.x - w / 2, y: at.y - h / 2, w, h }
}

/** The box an arrow's label takes on the board now, halfway along its route. */
export const arrowLabelOf = (arrow: ArrowElement, board: BoardDocument) =>
  arrowLabelBox(arrow.label ?? '', routeMiddle(arrowPath(arrow, board)))
