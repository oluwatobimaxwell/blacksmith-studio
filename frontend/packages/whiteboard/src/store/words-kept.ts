import type { BoardDocument } from '../model/board-document'
import type { BoardElement } from '../model/board-element'
import { definitionOf } from '../registry/element-registry'

/** What typing an element's words, or one part of them, comes to when it ends: the element with its new words, or its
 *  id to take away when it is nothing but words and was left with none, or nothing when the words did not change. */
export function wordsKept(
  board: BoardDocument,
  id: string,
  draft: string,
  part?: string | null,
): { changed: BoardElement } | { removed: string } | null {
  const element = board.elements[id]
  const words = element && definitionOf(element.type)?.words
  if (!element || !words) return null
  const before = words.get(element, part ?? undefined)
  if (words.onlyWords && !draft.trim() && !before.trim()) return { removed: id }
  return draft === before ? null : { changed: words.set(element, draft, part ?? undefined) }
}
