import type { BoardDocument } from '../model/board-document'
import { definitionOf } from '../registry/element-registry'

/** The ids that move when these do: each one and everything it carries, carried in turn, each once. */
export function carriedIds(board: BoardDocument, ids: readonly string[]): string[] {
  const seen = new Set<string>()
  const visit = (id: string) => {
    const element = board.elements[id]
    if (!element || seen.has(id)) return
    seen.add(id)
    definitionOf(element.type)?.carries?.(element, board).forEach(visit)
  }
  ids.forEach(visit)
  return [...seen]
}
