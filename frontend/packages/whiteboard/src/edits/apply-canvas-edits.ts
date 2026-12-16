import type { BoardDocument } from '../model/board-document'
import { withElements } from '../store/with-elements'
import { withoutElements } from '../store/without-elements'
import type { CanvasEditBatch } from './canvas-edit'
import { changedElements } from './changed-elements'
import { newElement } from './new-element'
import { placedElements } from './placed-elements'
import { reorderedBoard } from './reordered-board'

/** The agent's batches applied to a board in order. Each takes away, then changes fields, then adds and places what
 *  it adds, then brings elements to the front or sends them back. The batches are checked on the server before they
 *  come here. */
export function applyCanvasEdits(board: BoardDocument, batches: readonly CanvasEditBatch[]): BoardDocument {
  return batches.reduce(applied, board)
}

function applied(board: BoardDocument, batch: CanvasEditBatch): BoardDocument {
  const kept = withoutElements(board, new Set(batch.remove ?? []))
  const changed = changedElements(kept, batch.change ?? [])
  const added = (batch.add ?? []).map(newElement)
  const withAdded = withElements(
    withElements(kept, changed),
    added.map(({ element }) => element),
  )
  return reorderedBoard(withElements(withAdded, placedElements(withAdded, added)), batch.order)
}
