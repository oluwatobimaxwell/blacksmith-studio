import type { ElementBase } from '../../model/board-element'
import type { TextSize } from '../shared/text-sizes'

/** Words with no box: a title, a summary, a note in the margin. */
export interface TextElement extends ElementBase {
  type: 'text'
  text: string
  size?: TextSize | number
  /** The width it wraps at; left out, it runs on one line. */
  wrap?: number
  textAlign?: 'left' | 'center' | 'right'
}
