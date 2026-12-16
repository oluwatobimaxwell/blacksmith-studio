import { createKeptStore } from '../persistence'
import { keptViews } from './kept-views'
import { takeLegacyViews } from './legacy-views'
import { STUDIO_KEY } from './studio-key'
import type { StudioView } from './studio-view'

export interface StudioState {
  /** Each chat's view, by the chat's id: only what differs from how the studio first shows a chat. */
  views: Record<string, Partial<StudioView>>
  /** Whether the chats run down the studio's left, as last asked; null for the screen's own choice. */
  chats: boolean | null
}

/** How the studio shows each chat, kept between visits; views kept the old way, one key a chat, carried in once.
 *  Read through `useStudioView`, changed through `studioActions`, gone to through `useStudioGo`; not exported past the
 *  folder. The storage is flushed by the tests. */
export const { useStore: useStudioStore, storage: studioStorage } = createKeptStore<StudioState>({
  name: STUDIO_KEY,
  initial: { views: takeLegacyViews(), chats: null },
  partialize: ({ views, chats }) => ({ views: keptViews(views), chats }),
})
