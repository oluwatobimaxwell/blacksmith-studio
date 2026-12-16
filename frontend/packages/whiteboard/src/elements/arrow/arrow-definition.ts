import { contains } from '../../model/geometry'
import type { ElementDefinition } from '../../registry/element-definition'
import { joinAt } from '../../selection/join-at'
import type { ArrowElement } from './arrow-element'
import { arrowEnds } from './arrow-ends'
import { LineColourControl } from '../../chrome/controls/line-colour-control'
import { ArrowAnimateControl } from './arrow-animate-control'
import { ArrowFlowDefs } from './arrow-flow-defs'
import { ArrowHeadControl } from './arrow-head-control'
import { ArrowPatternControl } from './arrow-pattern-control'
import { ArrowRouteControl } from './arrow-route-control'
import { ArrowWeightControl } from './arrow-weight-control'
import { withEnd, withStart } from './arrow-joins'
import { ARROW_LABEL_LOOK, arrowLabelOf } from './arrow-label-box'
import { arrowPath } from './arrow-path'
import { freedArrow } from './freed-arrow'
import { relinkedArrow } from './relinked-arrow'
import { ArrowView } from './arrow-view'
import { drawArrow, JOIN_REACH } from './draw-arrow'
import { routeBox, routeDistance } from './route-points'

/** A pointer this close to the line, in board units, is on it. */
const NEAR = 8

/** Arrows: drawn by dragging, from a shape's dot or anywhere, their ends joined to what they are dropped on and
 *  following it; a label halfway along. */
export const arrowDefinition: ElementDefinition<ArrowElement> = {
  type: 'arrow',
  label: 'Arrow',
  create: (id, at) => ({ id, type: 'arrow', x: at.x, y: at.y, end: { x: at.x + 160, y: at.y } }),
  draw: (store, { point }) =>
    drawArrow(store, point, joinAt(store.getState().board, point, JOIN_REACH / store.getState().view.zoom)),
  bounds: (arrow, board) => routeBox(arrowPath(arrow, board)),
  map: 'none',
  hit: (arrow, point, board) =>
    routeDistance(arrowPath(arrow, board), point) <= NEAR ||
    (!!arrow.label && contains(arrowLabelOf(arrow, board), point)),
  move: (arrow, dx, dy) => ({
    ...arrow,
    x: arrow.x + dx,
    y: arrow.y + dy,
    end: { x: arrow.end.x + dx, y: arrow.end.y + dy },
  }),
  handles: {
    of: (arrow, board) => arrowEnds(arrow, board).map((end, at) => ({ id: at ? 'end' : 'start', at: end.at })),
    drag: (arrow, handle, point, board) => {
      const join = joinAt(board, point, NEAR, arrow.id)
      const other = handle === 'start' ? arrow.to : arrow.from
      const kept = join && join.id !== other ? join : null
      return handle === 'start' ? withStart(arrow, kept, point) : withEnd(arrow, kept, point)
    },
  },
  afterRemoved: freedArrow,
  relink: relinkedArrow,
  words: {
    get: (arrow) => arrow.label ?? '',
    set: (arrow, label) => ({ ...arrow, label: label || undefined }),
    box: arrowLabelOf,
    layout: { align: 'center', inset: 3 },
    look: () => ARROW_LABEL_LOOK,
  },
  View: ArrowView,
  controls: [
    ArrowRouteControl,
    LineColourControl,
    ArrowPatternControl,
    ArrowWeightControl,
    ArrowHeadControl,
    ArrowAnimateControl,
    'lock',
    'delete',
  ],
  Defs: ArrowFlowDefs,
}
