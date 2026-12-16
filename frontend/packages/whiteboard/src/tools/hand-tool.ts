import { panned } from '../canvas/viewport'
import type { Tool } from './tool'

/** Moving the view: the board follows the pointer. */
export const handTool: Tool = {
  start: (store, { screen: from }) => {
    const view = store.getState().view
    return {
      move: ({ screen }) => store.getState().setView(panned(view, screen.x - from.x, screen.y - from.y)),
      end: () => {},
    }
  },
}
