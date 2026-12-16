import { isCustomColour, PAGE_INK } from './board-colours'

/** The colour a line is drawn in, by the pen or between elements: the page's ink, a strong shade of its colour so it reads on the board, or its
 *  own custom colour. */
export const lineInk = (color: string | undefined) =>
  isCustomColour(color) ? color : color && color !== 'gray' ? `var(--chakra-colors-${color}-500)` : PAGE_INK
