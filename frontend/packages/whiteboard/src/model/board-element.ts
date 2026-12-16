/** What every element on the board has, whatever its type: its id, its type's name and where it stands. A type adds
 *  its own fields in its folder under `elements/`. */
export interface ElementBase {
  id: string
  type: string
  x: number
  y: number
  /** A locked element cannot be moved, resized or removed until it is unlocked. */
  locked?: boolean
}

/** Elements with a size of their own. */
export interface SizedElement extends ElementBase {
  w: number
  h: number
}

/** Any element the board holds. Each type narrows it by its `type`. */
export type BoardElement = ElementBase & Record<string, unknown>

/** Any element a board can hold: a type's own shape, or the loose one read back from a board. */
export type SomeElement = ElementBase | BoardElement
