import type { Point } from '../../model/geometry'
import { nextId } from '../../model/next-id'
import type { Join } from '../../selection/join-at'
import { joinAt } from '../../selection/join-at'
import type { BoardStoreApi } from '../../store/create-board-store'
import type { ToolGesture } from '../../tools/tool'
import type { ArrowElement } from './arrow-element'
import { withEnd, withStart } from './arrow-joins'

/** Dots and shapes catch an arrow's end within this many pixels on the screen. */
export const JOIN_REACH = 10
/** A press that moves less than this draws nothing. */
const LEAST = 6

/** Drawing an arrow out from a point, or from what `from` joins: its end follows the pointer and joins whatever it
 *  is dropped on. The whole draw is one step; a press that hardly moves draws nothing. */
export function drawArrow(store: BoardStoreApi, point: Point, from: Join | null): ToolGesture {
  const state = store.getState()
  const id = nextId(Object.keys(state.board.elements))
  const reach = () => JOIN_REACH / store.getState().view.zoom
  const start = withStart({ id, type: 'arrow', x: point.x, y: point.y, end: point }, from, point)
  state.startGesture()
  state.put([start])
  return {
    move: ({ point: to }) => {
      const join = joinAt(store.getState().board, to, reach(), id)
      store.getState().put([withEnd(start, join && join.id !== from?.id ? join : null, to)])
    },
    end: ({ point: to }) => {
      const now = store.getState()
      const arrow = now.board.elements[id] as ArrowElement | undefined
      if (!arrow || (!arrow.to && Math.hypot(to.x - point.x, to.y - point.y) < LEAST / now.view.zoom))
        return now.cancelGesture()
      now.endGesture()
      now.select([id])
      now.setTool('select')
    },
  }
}
