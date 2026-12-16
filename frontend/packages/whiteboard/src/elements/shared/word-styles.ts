import { wordInk } from './board-colours'

/** How marked words look, the same on the board and while they are typed. */
export const BOLD_WEIGHT = 600

export const CODE_STYLE = {
  fontFamily: 'mono',
  fontSize: '0.9em',
  bg: 'blackAlpha.100',
  _dark: { bg: 'whiteAlpha.200' },
  px: '0.25em',
  borderRadius: '4px',
} as const

/** Links read in the board's blue. */
export const LINK_INK = wordInk('blue')

/** How far a list's lines sit in from their markers. */
export const LIST_INDENT = '1.4em'
