import type { BoardDocument } from '../../model/board-document'
import type { ArrowElement } from './arrow-element'
import { freedArrow } from './freed-arrow'

/** An arrow copied with others: an end joined to something copied with it joins the copy, and an end joined to
 *  something left behind lies free where it was. */
export function relinkedArrow(
  arrow: ArrowElement,
  copies: ReadonlyMap<string, string>,
  board: BoardDocument,
): ArrowElement {
  const ends = [arrow.from, arrow.to].filter((id): id is string => !!id)
  const freed = freedArrow(arrow, new Set(ends.filter((id) => !copies.has(id))), board)
  return {
    ...freed,
    ...(freed.from ? { from: copies.get(freed.from) } : {}),
    ...(freed.to ? { to: copies.get(freed.to) } : {}),
  }
}
