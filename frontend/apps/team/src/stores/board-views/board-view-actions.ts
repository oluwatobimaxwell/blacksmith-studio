import type { Viewport } from '@blacksmith/whiteboard'
import { useBoardViewsStore } from './board-views-store'

/** Where a board was left, read once as it opens and kept as its view moves. */
export const boardViewActions = {
  of: (id: string): Viewport | undefined => useBoardViewsStore.getState().views[id],
  keep: (id: string, view: Viewport) =>
    useBoardViewsStore.setState(({ views }) => ({ views: { ...views, [id]: view } })),
}
