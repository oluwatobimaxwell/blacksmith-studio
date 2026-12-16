import type { ArtifactThread } from '@blacksmith/api'
import type { BoardHandle } from '@blacksmith/whiteboard'
import { boardAnchor } from './board-anchor'

/** Where a thread sits on the board: at its element's pin, so it moves with it, or on its spot. None for an element
 *  that is gone, or an anchor the board cannot read. */
export function threadPoint(thread: ArtifactThread, board: BoardHandle): { x: number; y: number } | null {
  const anchor = boardAnchor(thread.anchor)
  if (!anchor || !('elementId' in anchor)) return anchor
  return board.pinOf(anchor.elementId)
}
