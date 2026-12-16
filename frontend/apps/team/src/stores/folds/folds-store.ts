import { createKeptStore } from '../persistence'

export interface FoldsState {
  /** The sections folded shut, by their key; any other is open. */
  folded: Record<string, true>
}

/** Which sections of a details panel are folded, the same in every chat, kept between visits. Read through
 *  `useFolded`, changed through `foldActions`; not exported past the folder. */
export const { useStore: useFoldsStore } = createKeptStore<FoldsState>({
  name: 'studio:folds',
  initial: { folded: {} },
})
