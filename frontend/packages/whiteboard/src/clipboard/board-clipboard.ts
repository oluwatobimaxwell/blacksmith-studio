import type { BoardElement } from '../model/board-element'

/** Marks copied elements as the board's own, so pasting them anywhere else is plain text. */
const KIND = 'blacksmith-whiteboard'

/** Elements as copied, standing on their own. */
export const clipboardText = (elements: readonly BoardElement[]) => JSON.stringify({ kind: KIND, elements })

/** Elements copied from a board, read back; null for anything else. */
export function fromClipboard(text: string): BoardElement[] | null {
  try {
    const read = JSON.parse(text)
    return read?.kind === KIND && Array.isArray(read.elements) ? read.elements : null
  } catch {
    return null
  }
}
