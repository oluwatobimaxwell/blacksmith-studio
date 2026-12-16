import type { BoardDocument } from '../model/board-document'
import { unionOf } from '../model/geometry'
import { boundsOfElement } from '../registry/element-geometry'
import { fittedView, toBoard, zoomedAt, type Viewport } from './viewport'

type Screen = { width: number; height: number }

const middleOf = (screen: Screen) => ({ x: screen.width / 2, y: screen.height / 2 })

/** The board point in the middle of the screen. */
export const middlePoint = (view: Viewport, screen: Screen) => toBoard(view, middleOf(screen))

/** The view zoomed in or out about the middle of the screen. */
export const zoomedAbout = (view: Viewport, screen: Screen, factor: number) => zoomedAt(view, middleOf(screen), factor)

/** The view at full size, about the middle of the screen. */
export const fullSize = (view: Viewport, screen: Screen) => zoomedAt(view, middleOf(screen), 1 / view.zoom)

/** The area everything on the board covers, or nothing when it is empty. */
export const boardArea = (board: BoardDocument) =>
  unionOf(board.order.map((id) => boundsOfElement(board.elements[id]!, board)!).filter(Boolean))

/** The view that shows everything on the board, or the view as it is when the board is empty. */
export function fittedToBoard(view: Viewport, screen: Screen, board: BoardDocument): Viewport {
  const all = boardArea(board)
  return all ? fittedView(all, screen.width, screen.height) : view
}

/** The view at the same zoom with a board point in the middle of the screen. */
export const centredOn = (view: Viewport, screen: Screen, point: { x: number; y: number }): Viewport => ({
  ...view,
  x: point.x - screen.width / 2 / view.zoom,
  y: point.y - screen.height / 2 / view.zoom,
})
