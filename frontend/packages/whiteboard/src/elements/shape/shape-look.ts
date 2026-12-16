import type { WordsLook } from '../../registry/element-definition'
import { colourOf, PAGE_INK } from '../shared/board-colours'
import type { ShapeElement } from './shape-element'

/** A block's words: in its colour's ink, or the page's when it is only an edge. */
export const shapeLook = (shape: ShapeElement): WordsLook => ({
  ink: shape.hollow ? PAGE_INK : colourOf(shape.color, shape.tint).ink,
})
