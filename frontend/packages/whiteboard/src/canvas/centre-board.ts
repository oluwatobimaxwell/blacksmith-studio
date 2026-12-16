import type { BoardStoreApi } from '../store/create-board-store'
import { glideView } from './glide-view'
import { fittedToBoard } from './view-moves'

/** Glides the view to show everything on the board, centred; nothing moves on an empty board. */
export function centreBoard(store: BoardStoreApi) {
  const { view, screen, board } = store.getState()
  glideView(store, fittedToBoard(view, screen, board))
}
