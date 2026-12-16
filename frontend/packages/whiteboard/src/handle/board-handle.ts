import type { Point } from '../model/geometry'

/** An open board as what sits on top of it sees it, such as comment pins: points on the board and on the screen (from
 *  the board's top left), what lies under a point, and changes to the board or its view. */
export interface BoardHandle {
  /** The element on top at a board point, by its id and the words it is known by. */
  elementAt: (point: Point) => { id: string; label: string } | null
  /** Where a pin on an element sits on the board: its top right corner; null once it is gone. */
  pinOf: (id: string) => Point | null
  toBoard: (screen: Point) => Point
  toScreen: (point: Point) => Point
  /** Brings a board point into the middle of the view. */
  reveal: (point: Point) => void
  /** Called after each change to the board or its view; answers how to stop. */
  subscribe: (listener: () => void) => () => void
}
