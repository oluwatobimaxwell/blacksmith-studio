import type { BoardDocument } from '../model/board-document'

/** How many steps undo reaches back. */
const DEPTH = 100

/** Steps back and forward, each the board as it was. */
export interface BoardHistory {
  past: BoardDocument[]
  future: BoardDocument[]
}

export const EMPTY_HISTORY: BoardHistory = { past: [], future: [] }

/** A step taken: the board before it kept to go back to, and the way forward forgotten. */
export const stepped = (history: BoardHistory, before: BoardDocument): BoardHistory => ({
  past: [...history.past, before].slice(-DEPTH),
  future: [],
})

/** One step back from `now`, or nothing when there is none. */
export function stepBack(history: BoardHistory, now: BoardDocument) {
  const previous = history.past.at(-1)
  if (!previous) return null
  return { board: previous, history: { past: history.past.slice(0, -1), future: [now, ...history.future] } }
}

/** One step forward from `now`, or nothing when there is none. */
export function stepForward(history: BoardHistory, now: BoardDocument) {
  const next = history.future[0]
  if (!next) return null
  return { board: next, history: { past: [...history.past, now], future: history.future.slice(1) } }
}
