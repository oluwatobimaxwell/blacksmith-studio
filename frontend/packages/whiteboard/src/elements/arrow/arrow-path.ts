import type { BoardDocument } from '../../model/board-document'
import type { ArrowElement } from './arrow-element'
import { arrowEnds } from './arrow-ends'
import { arrowRoute } from './arrow-route'
import { curvedRoute } from './curved-route'

/** The points an arrow runs through on the board now, by its route. */
export function arrowPath(arrow: ArrowElement, board: BoardDocument) {
  const [start, end] = arrowEnds(arrow, board)
  if (arrow.route === 'straight') return [start.at, end.at]
  if (arrow.route === 'curved') return curvedRoute(start, end)
  return arrowRoute(start, end)
}
