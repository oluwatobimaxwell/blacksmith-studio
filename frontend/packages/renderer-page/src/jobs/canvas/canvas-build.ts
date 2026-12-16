import { applyCanvasEdits, type BoardDocument, type CanvasEditBatch } from '@blacksmith/whiteboard'

/** The agent's edits built into a board in our own format, placed as the board places them. */
export async function canvasBuild(input: { board: BoardDocument; edits: CanvasEditBatch[] }) {
  return { board: applyCanvasEdits(input.board, input.edits) }
}
