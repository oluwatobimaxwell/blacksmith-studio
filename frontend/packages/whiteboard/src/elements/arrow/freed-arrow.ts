import type { BoardDocument } from '../../model/board-document'
import type { ArrowElement } from './arrow-element'
import { arrowEnds } from './arrow-ends'
import { withEnd, withStart } from './arrow-joins'

/** An arrow whose ends joined to any of `gone` are let go, each left lying where it was. */
export function freedArrow(arrow: ArrowElement, gone: ReadonlySet<string>, board: BoardDocument): ArrowElement {
  const [start, end] = arrowEnds(arrow, board)
  const freed = gone.has(arrow.from ?? '') ? withStart(arrow, null, start.at) : arrow
  return gone.has(arrow.to ?? '') ? withEnd(freed, null, end.at) : freed
}
