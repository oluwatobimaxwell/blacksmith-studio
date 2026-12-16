import type { SizedElement } from '../../model/board-element'
import type { BoardColour } from '../shared/board-colours'
import type { TextSize } from '../shared/text-sizes'

/** A sticky note: a square card in a colour, with words from its top left. */
export interface NoteElement extends SizedElement {
  type: 'note'
  color?: BoardColour
  /** How strong its fill is, from 0 for the page to 100 for the whole colour; left out, a soft tint. */
  tint?: number
  text?: string
  size?: TextSize | number
  textAlign?: 'left' | 'center' | 'right'
}
