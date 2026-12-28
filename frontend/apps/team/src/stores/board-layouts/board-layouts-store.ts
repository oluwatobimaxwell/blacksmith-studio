import { createKeptStore } from '../persistence'

export interface BoardLayoutsState {
  /** The layout each board was last shown in, by the board's key. */
  layouts: Record<string, string>
}

/** How each board of tasks was last laid out, kept between visits, for it to open the same way. Read through
 *  `useKeptLayout`, changed through `boardLayoutActions`; not exported past the folder. */
export const { useStore: useBoardLayoutsStore } = createKeptStore<BoardLayoutsState>({
  name: 'studio:board-layouts',
  initial: { layouts: {} },
})
