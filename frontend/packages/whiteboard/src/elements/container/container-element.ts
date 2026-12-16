import type { SizedElement } from '../../model/board-element'
import type { BoardColour } from '../shared/board-colours'

/** A group: a titled area drawn behind what it holds, which moves along with it. */
export interface ContainerElement extends SizedElement {
  type: 'container'
  title?: string
  color?: BoardColour
  /** How strong its fill is, from 0 for the page to 100 for the whole colour; left out, a soft tint. */
  tint?: number
}
