import type { SizedElement } from '../../model/board-element'
import type { BoardColour } from '../shared/board-colours'
import type { TextSize } from '../shared/text-sizes'
import type { ShapeKind } from './shape-outlines'

/** A block: a shape of one of the kinds, filled with a colour, with words inside it. */
export interface ShapeElement extends SizedElement {
  type: 'shape'
  kind: ShapeKind
  color?: BoardColour
  /** How strong its fill is, from 0 for the page to 100 for the whole colour; left out, a soft tint. */
  tint?: number
  text?: string
  size?: TextSize | number
  textAlign?: 'left' | 'center' | 'right'
  /** No fill: only its outline. */
  hollow?: boolean
}
