import type { Viewport } from '@blacksmith/whiteboard'
import { createKeptStore } from '../persistence'

export interface BoardViewsState {
  /** Where each board was last left, by its document's id. */
  views: Record<string, Viewport>
}

/** Where each whiteboard was left, kept between visits, for it to open there again. Read and changed through
 *  `boardViewActions`; not exported past the folder. */
export const { useStore: useBoardViewsStore } = createKeptStore<BoardViewsState>({
  name: 'studio:board-views',
  initial: { views: {} },
})
