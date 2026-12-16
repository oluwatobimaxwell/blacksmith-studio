/** One element the agent adds: its own id and type and the fields its type keeps, and where it goes: a cell of the
 *  grid (`row`, `col`), the group it sits in (`in`), or for a note what it remarks on (`about`). `x` and `y` place it
 *  by hand instead. The placing fields are used to lay it out and not kept. */
export interface CanvasNewElement {
  id: string
  type: string
  row?: number
  col?: number
  in?: string
  about?: string
  [field: string]: unknown
}

/** Fields to change on an element already on the board, by its id. */
export interface CanvasChange {
  id: string
  [field: string]: unknown
}

/** What to draw over everything else and what under it, by id. */
export interface CanvasOrder {
  front?: string[]
  back?: string[]
}

/** One batch of the agent's edits to a board, applied in order: take away, change, add, then reorder. */
export interface CanvasEditBatch {
  add?: CanvasNewElement[]
  change?: CanvasChange[]
  remove?: string[]
  order?: CanvasOrder
}
