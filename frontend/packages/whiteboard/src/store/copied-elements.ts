import type { BoardDocument } from '../model/board-document'
import type { BoardElement } from '../model/board-element'
import { boardOf } from '../model/board-of'
import { nextId } from '../model/next-id'
import { movedElement } from '../registry/element-geometry'
import { definitionOf } from '../registry/element-registry'

/** Copies of elements that stand on their own, to put on a board, moved by a distance: each with a new id not taken
 *  there, unlocked, and the ids it names made its fellow copies' (an arrow joins the copies of what it joined). */
export function copiedElements(
  elements: readonly BoardElement[],
  onto: BoardDocument,
  dx: number,
  dy: number,
): BoardElement[] {
  const from = boardOf(elements)
  const taken = new Set(Object.keys(onto.elements))
  const copies = new Map<string, string>()
  for (const element of elements) {
    const id = nextId(taken)
    taken.add(id)
    copies.set(element.id, id)
  }
  return elements.map((element) => {
    const relink = definitionOf(element.type)?.relink
    const relinked = relink ? relink(element, copies, from) : element
    return { ...movedElement(relinked, dx, dy), id: copies.get(element.id)!, locked: false }
  })
}
