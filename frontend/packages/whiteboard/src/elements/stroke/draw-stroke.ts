import type { Point } from '../../model/geometry'
import { nextId } from '../../model/next-id'
import type { BoardStoreApi } from '../../store/create-board-store'
import type { ToolGesture } from '../../tools/tool'
import type { StrokeElement } from './stroke-element'

/** A point closer than this many pixels on the screen to the last one is not kept. */
const LEAST = 1.5

/** Drawing with the pen from a point: the line follows the pointer until it lifts, and the whole line is one step. The
 *  pen stays in hand for the next line. */
export function drawStroke(store: BoardStoreApi, start: Point): ToolGesture {
  const state = store.getState()
  const id = nextId(Object.keys(state.board.elements))
  const stroke: StrokeElement = { id, type: 'stroke', x: start.x, y: start.y, points: [0, 0] }
  let last = start
  state.startGesture()
  state.select([])
  state.put([stroke])
  return {
    move: ({ point }) => {
      if (Math.hypot(point.x - last.x, point.y - last.y) < LEAST / store.getState().view.zoom) return
      last = point
      stroke.points = [...stroke.points, point.x - start.x, point.y - start.y]
      store.getState().put([{ ...stroke }])
    },
    end: () => store.getState().endGesture(),
  }
}
