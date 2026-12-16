import type { BoardElement } from './board-element'

/** Whether two elements hold the same fields, whether or not they are the same object: a board read back from where it
 *  is kept is all new objects. */
export const sameElement = (a: BoardElement | undefined, b: BoardElement | undefined) =>
  a === b || (!!a && !!b && JSON.stringify(a) === JSON.stringify(b))
