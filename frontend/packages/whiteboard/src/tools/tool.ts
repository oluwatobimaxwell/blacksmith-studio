import type { Point } from '../model/geometry'
import type { BoardStoreApi } from '../store/create-board-store'

/** Where a pointer is: on the board, on the screen, and whether shift is held. */
export interface PointerInput {
  point: Point
  screen: Point
  shift: boolean
}

/** A gesture a tool started, followed until the pointer lifts. */
export interface ToolGesture {
  move: (input: PointerInput) => void
  end: (input: PointerInput) => void
}

/** A tool: what pressing on the board with it starts. */
export interface Tool {
  start: (store: BoardStoreApi, input: PointerInput) => ToolGesture | null
}
